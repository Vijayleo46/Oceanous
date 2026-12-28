import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '1mb' }));

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getHttpStatusFromError(err: unknown): number {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('400')) return 400;
  if (msg.includes('PERMISSION_DENIED') || msg.includes('403')) return 403;
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) return 429;
  return 500;
}

// 1. AI Tutor Endpoint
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
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CHSL 2026 Last Mission server listening on port ${PORT}`);
  });
}

startServer();
