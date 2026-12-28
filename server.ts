import 'dotenv/config';
import express from 'express';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  classifyComplexity,
  getCachedAnswer,
  getInstantSuggestions,
  getKnowledgeStats,
  retrieveKnowledge,
  setCachedAnswer,
  warmupKnowledgeEmbeddings,
} from './server/knowledgeBase.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

// Lightweight gzip compression for JSON API responses (never buffers SSE streams)
app.use((req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (
    !req.path.startsWith('/api/') ||
    req.path === '/api/ai/tutor/stream' ||
    !acceptEncoding.includes('gzip')
  ) {
    return next();
  }
  const origJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    try {
      const payload = Buffer.from(JSON.stringify(body), 'utf8');
      if (payload.length < 1024) {
        return origJson(body);
      }
      const compressed = zlib.gzipSync(payload);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', String(compressed.length));
      return res.send(compressed);
    } catch {
      return origJson(body);
    }
  }) as typeof res.json;
  next();
});

let cachedAiClient: GoogleGenAI | null = null;
function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  if (!cachedAiClient) {
    cachedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAiClient;
}

function getHttpStatusFromError(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('400')) return 400;
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) return 403;
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) return 429;
  return 500;
}

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// 0a. Instant Search Suggestions while typing (<5ms from preloaded Oceanous KB)
app.get('/api/ai/tutor/suggest', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 160) : '';
  const subject = typeof req.query.subject === 'string' ? req.query.subject.slice(0, 60) : 'All';
  const suggestions = getInstantSuggestions(q, subject, 6);
  res.setHeader('Cache-Control', 'private, max-age=30');
  return res.json({ suggestions });
});

// 0b. Knowledge Base readiness summary
app.get('/api/ai/tutor/stats', (_req, res) => {
  return res.json(getKnowledgeStats());
});

// 0c. Ultra-Fast Streaming AI Tutor (SSE + Hybrid Semantic Search + Server Cache)
app.post('/api/ai/tutor/stream', async (req, res) => {
  const startedAt = Date.now();
  const { question, subject, history } = req.body ?? {};
  if (typeof question !== 'string' || question.trim().length < 2 || question.trim().length > 1500) {
    return res.status(400).json({ error: 'Please enter a valid question (2 to 1500 characters).' });
  }
  const cleanQuestion = question.trim();
  const cleanSubject =
    typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'All';

  // Build safe bounded multi-turn history if supplied
  const safeHistory = Array.isArray(history)
    ? history
        .slice(-4)
        .filter(
          (m): m is { role: 'user' | 'assistant'; text: string } =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0,
        )
        .map((m) => ({
          role: m.role,
          text: m.text.trim().slice(0, 900),
        }))
    : [];

  // Set SSE headers immediately so the browser never sits waiting
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  try {
    // 1. Check server-side response cache first (only for single-turn fresh queries for highest precision)
    if (safeHistory.length === 0) {
      const cached = getCachedAnswer(cleanQuestion, cleanSubject);
      if (cached) {
        res.write(
          formatSse('meta', {
            ...cached.meta,
            cacheHit: true,
            usedEmbeddings: false,
            retrievalMs: Date.now() - startedAt,
          }),
        );
        // Stream cached answer smoothly in small fast chunks for instant ChatGPT-like feel
        const words = cached.fullText.split(/(\s+)/);
        const step = 6;
        for (let i = 0; i < words.length && !clientClosed; i += step) {
          res.write(formatSse('delta', { text: words.slice(i, i + step).join('') }));
          await new Promise((r) => setTimeout(r, 8));
        }
        if (!clientClosed) {
          res.write(
            formatSse('done', {
              totalMs: Date.now() - startedAt,
              cacheHit: true,
            }),
          );
          res.end();
        }
        return;
      }
    }

    // 2. Hybrid semantic + lexical retrieval from preloaded Oceanous Knowledge Base
    const ai = getAiClient();
    const complexity = classifyComplexity(cleanQuestion);
    const retrieval = await retrieveKnowledge(cleanQuestion, cleanSubject, ai, 5);
    const retrievalMs = Date.now() - startedAt;

    const metaPayload = {
      retrievedSources: retrieval.chunks.map((c) => ({
        id: c.id,
        sourceType: c.sourceType,
        subject: c.subject,
        topic: c.topic,
        title: c.title,
        score: c.score,
        matchMode: c.matchMode,
      })),
      hasRelevantContext: retrieval.hasRelevantContext,
      usedEmbeddings: retrieval.usedEmbeddings,
      complexity,
      recommendedNextTopic: retrieval.recommendedNextTopic,
      relatedQuestions: retrieval.relatedQuestions,
      cacheHit: false,
      retrievalMs,
    };

    if (clientClosed) return;
    res.write(formatSse('meta', metaPayload));

    // 3. Strict grounding rule: if nothing in Oceanous KB matches, do NOT hallucinate
    if (!retrieval.hasRelevantContext && safeHistory.length === 0) {
      const notFoundText = [
        '## Direct Answer',
        'This topic is **not currently available** in the Oceanous SSC CHSL knowledge base, so I cannot invent or guess an answer.',
        '',
        '## Simple Explanation',
        'Oceanous AI Tutor strictly grounds answers in the official SSC CHSL syllabus, publicly available PYQ patterns, our Formula Library, Grammar Rules, Reasoning Shortcuts, Static GK Notes, and Current Affairs Database.',
        '',
        '## Key Points',
        '- Try rephrasing your doubt with a specific SSC CHSL topic (e.g., *Trigonometry*, *Subject-Verb Agreement*, *Clock Angle*, *Constitutional Amendments*).',
        '- Switch the Subject selector above to match your question.',
        '- Use **Generate Practice** tab if you want original syllabus-based MCQs on any official topic.',
        '',
        '## Recommended Next Topic',
        retrieval.recommendedNextTopic,
      ].join('\n');

      res.write(formatSse('delta', { text: notFoundText }));
      res.write(formatSse('done', { totalMs: Date.now() - startedAt, cacheHit: false }));
      res.end();
      return;
    }

    // 4. Construct concise grounded context for minimal latency & maximum accuracy
    const contextBlock = retrieval.chunks
      .map(
        (c, idx) =>
          `[Source ${idx + 1} · ${c.sourceType} · ${c.subject} — ${c.topic}]\nTitle: ${c.title}\n${c.content}`,
      )
      .join('\n\n');

    const historyBlock =
      safeHistory.length > 0
        ? `\nRecent conversation context:\n${safeHistory
            .map((m) => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.text}`)
            .join('\n')}\n`
        : '';

    const systemInstruction = [
      'You are Oceanous AI Tutor, a fast, calm, student-friendly SSC CHSL Tier-1 mentor.',
      'CRITICAL GROUNDING RULES:',
      '1. Answer ONLY using facts, formulas, grammar rules, shortcuts, and PYQ mechanics present in the RETRIEVED OCEANOUS KNOWLEDGE BASE below (plus elementary arithmetic when solving a math problem using a retrieved formula).',
      '2. NEVER hallucinate, invent statistics, fabricate dates, or claim leaked/actual upcoming SSC CHSL exam papers.',
      '3. If the retrieved knowledge base does not contain the specific fact requested, clearly state: "That specific detail is not available in the current Oceanous knowledge base."',
      '4. Keep explanations crisp, clear, and scannable so students revise quickly.',
      '5. Always use clean Markdown with these exact headings (skip Shortcut / Trick only if truly not applicable):',
      '## Direct Answer',
      '## Simple Explanation',
      '## Shortcut / Trick',
      '## Key Points',
      '## Related Practice Questions',
      '## Recommended Next Topic',
      '6. Format equations clearly using plain symbols (x², √, θ, π, ⇒) or inline `$...$` / `$$...$$` math.',
    ].join('\n');

    const userPrompt = [
      `Subject filter: ${cleanSubject}`,
      historyBlock,
      'RETRIEVED OCEANOUS KNOWLEDGE BASE:',
      contextBlock || '(No direct chunk matched — check conversation context carefully.)',
      '',
      `RELATED PRACTICE QUESTIONS AVAILABLE:`,
      retrieval.relatedQuestions.length > 0
        ? retrieval.relatedQuestions
            .map((rq, idx) => `${idx + 1}. [${rq.subject} · ${rq.topic}] ${rq.question}`)
            .join('\n')
        : 'None directly matched.',
      '',
      `Suggested Next Topic from Syllabus: ${retrieval.recommendedNextTopic}`,
      '',
      `Student Question: ${cleanQuestion}`,
    ].join('\n');

    // 5. Stream directly from Gemini Helium with minimal/low thinking for ChatGPT-like speed
    const stream = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: userPrompt,
      stream: true,
      store: false,
      generation_config: {
        thinking_level: complexity === 'complex' ? 'low' : 'minimal',
      },
    });

    let fullText = '';
    for await (const event of stream) {
      if (clientClosed) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        fullText += event.delta.text;
        res.write(formatSse('delta', { text: event.delta.text }));
      }
    }

    if (!clientClosed) {
      if (fullText.trim().length > 0 && safeHistory.length === 0) {
        setCachedAnswer(cleanQuestion, cleanSubject, {
          fullText,
          meta: {
            retrievedSources: metaPayload.retrievedSources,
            hasRelevantContext: metaPayload.hasRelevantContext,
            complexity: metaPayload.complexity,
            recommendedNextTopic: metaPayload.recommendedNextTopic,
            relatedQuestions: metaPayload.relatedQuestions,
          },
        });
      }
      res.write(
        formatSse('done', {
          totalMs: Date.now() - startedAt,
          cacheHit: false,
        }),
      );
      res.end();
    }
  } catch (err) {
    console.error('AI Tutor Stream error:', err);
    if (!clientClosed) {
      const msg = err instanceof Error ? err.message : 'Unable to stream response from AI Tutor.';
      res.write(formatSse('error', { error: msg }));
      res.end();
    }
  }
});

// 1. AI Tutor Endpoint (structured JSON for inline Subject/PYQ explanations)
app.post('/api/ai/tutor', async (req, res) => {
  try {
    const { question, subject } = req.body ?? {};
    if (typeof question !== 'string' || question.trim().length < 4 || question.trim().length > 1500) {
      return res.status(400).json({ error: 'Please enter a valid SSC question (4 to 1500 characters).' });
    }
    const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'SSC CHSL Tier-1';

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are an elite SSC CHSL Tier-1 mentor. Provide concise, accurate, exam-ready explanations tailored to the 60-minute 100-question CBT format. Never claim to provide leaked or upcoming real exam papers; only generate original SSC-pattern practice items.',
      input: `Subject focus: ${cleanSubject}\nStudent question:\n${question.trim()}\n\nReturn a structured SSC CHSL Tier-1 explanation with step-by-step logic, a 15-second shortcut trick, core formula/rule, an easier intuitive method, and 2 original SSC-pattern practice questions.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            stepByStep: {
              type: 'array',
              items: { type: 'string' },
              description: 'Ordered step-by-step solution.',
            },
            shortcutTrick: {
              type: 'string',
              description: 'Fast exam shortcut or option-elimination trick.',
            },
            formulaUsed: {
              type: 'string',
              description: 'Core formula, grammar rule, or reasoning principle.',
            },
            easierMethod: {
              type: 'string',
              description: 'Alternative simpler intuition or mental math approach.',
            },
            similarQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['stepByStep', 'shortcutTrick', 'formulaUsed', 'easierMethod', 'similarQuestions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from AI Tutor.' });
    }
    const parsed = JSON.parse(raw);
    return res.json(parsed);
  } catch (err) {
    console.error('AI Tutor error:', err);
    const status = getHttpStatusFromError(err);
    const message = err instanceof Error ? err.message : 'Failed to generate AI Tutor explanation.';
    return res.status(status).json({ error: message });
  }
});

// 2. AI Mock Test Performance Analysis
app.post('/api/ai/mock-analysis', async (req, res) => {
  try {
    const { testTitle, mode, score, maxScore, accuracy, timeSpentSeconds, sectionBreakdown, weakTopics } = req.body ?? {};
    if (typeof testTitle !== 'string' || typeof score !== 'number' || typeof maxScore !== 'number') {
      return res.status(400).json({ error: 'Invalid mock test payload.' });
    }

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are an SSC CHSL Tier-1 performance analyst. Give sharp, realistic, actionable feedback based on +2 / -0.5 marking and 60-minute pacing.',
      input: `Test: ${testTitle} (${mode})\nScore: ${score}/${maxScore}\nAccuracy: ${accuracy}%\nTime spent: ${timeSpentSeconds}s\nSection breakdown: ${JSON.stringify(sectionBreakdown ?? {})}\nWeak topics noticed: ${JSON.stringify(weakTopics ?? [])}\n\nProvide a concise diagnosis, strengths, priority fixes, time strategy, and 3 immediate drill tasks.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            priorityFixes: { type: 'array', items: { type: 'string' } },
            timeStrategy: { type: 'string' },
            nextDrillPlan: { type: 'array', items: { type: 'string' } },
          },
          required: ['summary', 'strengths', 'priorityFixes', 'timeStrategy', 'nextDrillPlan'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from AI Performance Analyzer.' });
    }
    return res.json(JSON.parse(raw));
  } catch (err) {
    console.error('AI Mock Analysis error:', err);
    const status = getHttpStatusFromError(err);
    const message = err instanceof Error ? err.message : 'Failed to analyze mock test.';
    return res.status(status).json({ error: message });
  }
});

// 3. AI Weak Area Improvement Plan
app.post('/api/ai/weak-area-plan', async (req, res) => {
  try {
    const { wrongTopics, accuracyBySubject, daysRemaining } = req.body ?? {};
    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a high-precision SSC CHSL Tier-1 coach specializing in final-days score maximization. Recommend targeted revision topics, a practical daily plan, and 3 original SSC-level practice MCQs.',
      input: `Days left before exam: ${daysRemaining ?? 30}\nAccuracy by subject: ${JSON.stringify(accuracyBySubject ?? {})}\nTop mistake topics: ${JSON.stringify(wrongTopics ?? [])}\n\nGenerate a recovery blueprint.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            diagnosis: { type: 'string' },
            topicsToRevise: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: { type: 'string' },
                  topic: { type: 'string' },
                  priority: { type: 'string' },
                  reason: { type: 'string' },
                  targetQuestions: { type: 'integer' },
                },
                required: ['subject', 'topic', 'priority', 'reason', 'targetQuestions'],
              },
            },
            dailyImprovementPlan: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayLabel: { type: 'string' },
                  focus: { type: 'string' },
                  actionItem: { type: 'string' },
                  minutes: { type: 'integer' },
                },
                required: ['dayLabel', 'focus', 'actionItem', 'minutes'],
              },
            },
            practiceQuestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: { type: 'string' },
                  topic: { type: 'string' },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['subject', 'topic', 'prompt', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['diagnosis', 'topicsToRevise', 'dailyImprovementPlan', 'practiceQuestions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from AI Weak Area Coach.' });
    }
    return res.json(JSON.parse(raw));
  } catch (err) {
    console.error('AI Weak Area error:', err);
    const status = getHttpStatusFromError(err);
    const message = err instanceof Error ? err.message : 'Failed to generate improvement plan.';
    return res.status(status).json({ error: message });
  }
});

// 4. AI Syllabus Practice & Topic Quiz Generator
app.post('/api/ai/generate-practice', async (req, res) => {
  try {
    const { subject, topic, difficulty, count, mode } = req.body ?? {};
    const cleanSubject = typeof subject === 'string' && subject.trim() ? subject.trim().slice(0, 60) : 'Quantitative Aptitude';
    const cleanTopic = typeof topic === 'string' && topic.trim() ? topic.trim().slice(0, 120) : 'Mixed Syllabus';
    const cleanDifficulty = difficulty === 'Easy' || difficulty === 'Hard' ? difficulty : 'Medium';
    const targetCount = Math.max(1, Math.min(8, Number(count) || 4));
    const genMode = mode === 'quiz' ? 'timed topic quiz' : 'syllabus practice set';

    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are the OCEANOUS SSC CHSL Curriculum Engine. Generate strictly original, syllabus-aligned practice MCQs modeled on official SSC CHSL Tier-1 difficulty (+2 / -0.5 marks). Never claim leaked or upcoming exam questions.',
      input: `Generate a ${genMode} of ${targetCount} original SSC CHSL Tier-1 questions.\nSubject: ${cleanSubject}\nTopic: ${cleanTopic}\nDifficulty: ${cleanDifficulty}\n\nEach item must include subtopic, prompt, 4 distinct options, correctIndex (0-3), detailed step-by-step explanation, fast shortcut method, estimated timeRequiredSeconds (20-60), and 2-3 tags.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            setTitle: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subtopic: { type: 'string' },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  shortcut: { type: 'string' },
                  timeRequiredSeconds: { type: 'integer' },
                  tags: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'subtopic',
                  'prompt',
                  'options',
                  'correctIndex',
                  'explanation',
                  'shortcut',
                  'timeRequiredSeconds',
                  'tags',
                ],
              },
            },
          },
          required: ['setTitle', 'questions'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from AI Practice Generator.' });
    }
    return res.json(JSON.parse(raw));
  } catch (err) {
    console.error('AI Practice Generator error:', err);
    const status = getHttpStatusFromError(err);
    const message = err instanceof Error ? err.message : 'Failed to generate practice questions.';
    return res.status(status).json({ error: message });
  }
});

// 5. AI Mistake-Based Similar Question Recommender
app.post('/api/ai/similar-recommendations', async (req, res) => {
  try {
    const { missedQuestions, weakTopics } = req.body ?? {};
    const ai = getAiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are the OCEANOUS Adaptive Learning Engine. Based on a student’s recent mistakes, diagnose the conceptual gap and generate 3 targeted original SSC CHSL Tier-1 questions that test the same recurring mechanics.',
      input: `Missed question summaries: ${JSON.stringify(missedQuestions ?? []).slice(0, 2000)}\nWeak topics: ${JSON.stringify(weakTopics ?? []).slice(0, 800)}\n\nReturn a concise root-cause pattern note and 3 original follow-up MCQs.`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            patternDiagnosis: { type: 'string' },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  subject: { type: 'string' },
                  topic: { type: 'string' },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                  shortcut: { type: 'string' },
                },
                required: ['subject', 'topic', 'prompt', 'options', 'correctIndex', 'explanation', 'shortcut'],
              },
            },
          },
          required: ['patternDiagnosis', 'recommendations'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      return res.status(502).json({ error: 'Empty response from AI Recommender.' });
    }
    return res.json(JSON.parse(raw));
  } catch (err) {
    console.error('AI Recommender error:', err);
    const status = getHttpStatusFromError(err);
    const message = err instanceof Error ? err.message : 'Failed to generate recommendations.';
    return res.status(status).json({ error: message });
  }
});

async function startServer() {
  const PORT = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Oceanous AI Tutor server listening on port ${PORT}`);
    // Warm up semantic embeddings asynchronously without blocking startup
    if (process.env.GEMINI_API_KEY) {
      void warmupKnowledgeEmbeddings(getAiClient());
    }
  });
}

startServer();
