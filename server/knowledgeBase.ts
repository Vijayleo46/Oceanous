import type { GoogleGenAI } from '@google/genai';
import { SSC_CHSL_SYLLABUS } from '../src/data/syllabus.ts';
import {
  CURRENT_AFFAIRS,
  DAILY_CA_QUIZ,
  FORMULA_CARDS,
} from '../src/data/studyContent.ts';
import {
  PYQ_BANK,
  REPEATED_TRENDS,
  TOPIC_REVISION_SETS,
} from '../src/data/questions.ts';

export type KnowledgeSourceType =
  | 'Syllabus'
  | 'Formula'
  | 'Grammar Rule'
  | 'Reasoning Trick'
  | 'GK Note'
  | 'Current Affairs'
  | 'PYQ'
  | 'Trend'
  | 'Revision Set';

export interface KnowledgeChunk {
  id: string;
  sourceType: KnowledgeSourceType;
  subject: string;
  topic: string;
  title: string;
  content: string;
  searchText: string;
  tokens: Set<string>;
  tokenFreq: Map<string, number>;
}

export interface RetrievedChunk {
  id: string;
  sourceType: KnowledgeSourceType;
  subject: string;
  topic: string;
  title: string;
  content: string;
  score: number;
  matchMode: 'hybrid' | 'semantic' | 'lexical';
}

export interface SearchSuggestion {
  title: string;
  query: string;
  subject: string;
  sourceType: KnowledgeSourceType;
}

export interface RelatedPracticeRef {
  id: string;
  subject: string;
  topic: string;
  question: string;
  shortcut: string;
  repeatFrequency: number;
}

export interface KnowledgeRetrievalResult {
  chunks: RetrievedChunk[];
  hasRelevantContext: boolean;
  topScore: number;
  usedEmbeddings: boolean;
  relatedQuestions: RelatedPracticeRef[];
  recommendedNextTopic: string;
}

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'on', 'at', 'of', 'to', 'a', 'an', 'and', 'or', 'for', 'with',
  'by', 'from', 'as', 'that', 'this', 'what', 'how', 'why', 'when', 'where', 'which',
  'who', 'can', 'you', 'me', 'my', 'tell', 'explain', 'give', 'please', 'about',
  'ssc', 'chsl', 'exam', 'tier', 'question', 'help', 'fast', 'quick', 'do', 'does',
  'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'will', 'would',
  'should', 'could', 'it', 'its', 'they', 'them', 'their', 'we', 'our', 'i',
]);

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s+\-/%²³⁴^=θπ√]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(input: string): { tokens: Set<string>; freq: Map<string, number> } {
  const clean = normalizeText(input);
  const raw = clean.split(' ').filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  const tokens = new Set<string>();
  const freq = new Map<string, number>();
  for (const t of raw) {
    tokens.add(t);
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  return { tokens, freq };
}

function makeChunk(
  id: string,
  sourceType: KnowledgeSourceType,
  subject: string,
  topic: string,
  title: string,
  content: string,
): KnowledgeChunk {
  const searchText = `${subject} ${topic} ${title} ${content}`;
  const { tokens, freq } = tokenize(searchText);
  return { id, sourceType, subject, topic, title, content, searchText, tokens, tokenFreq: freq };
}

// Preload all trusted Oceanous knowledge sources into memory once
const KNOWLEDGE_CHUNKS: KnowledgeChunk[] = (() => {
  const chunks: KnowledgeChunk[] = [];

  // 1. Official SSC CHSL Syllabus
  for (const subj of SSC_CHSL_SYLLABUS) {
    for (const t of subj.topics) {
      chunks.push(
        makeChunk(
          `syl_${subj.id}_${t.topic}`.replace(/\s+/g, '_').toLowerCase(),
          'Syllabus',
          subj.id,
          t.topic,
          `${subj.officialTitle} — ${t.topic}`,
          `Weightage: ${t.weightage}. Average Tier-1 Questions: ${t.avgQuestionsInTier1}. Key Subtopics: ${t.subtopics.join(', ')}.`,
        ),
      );
    }
  }

  // 2. Formula Library, English Grammar Rules, Reasoning Shortcuts & Static GK Notes
  for (const card of FORMULA_CARDS) {
    const sourceType: KnowledgeSourceType =
      card.category === 'Maths Formulas'
        ? 'Formula'
        : card.category === 'English Grammar Rules'
          ? 'Grammar Rule'
          : card.category === 'Reasoning Shortcuts'
            ? 'Reasoning Trick'
            : 'GK Note';
    const subject =
      card.category === 'Maths Formulas'
        ? 'Quantitative Aptitude'
        : card.category === 'English Grammar Rules'
          ? 'English'
          : card.category === 'Reasoning Shortcuts'
            ? 'Reasoning'
            : 'General Awareness';
    chunks.push(
      makeChunk(
        `card_${card.id}`,
        sourceType,
        subject,
        card.topic,
        card.title,
        `Rule/Formula: ${card.formula}\nWorked Example: ${card.example}\nExam Note: ${card.examNote}`,
      ),
    );
  }

  // 3. Repeated PYQ Trends
  for (const trend of REPEATED_TRENDS) {
    chunks.push(
      makeChunk(
        `trend_${trend.id}`,
        'Trend',
        trend.subject,
        trend.concept,
        `${trend.concept} (Repeated ${trend.frequency2018to2025}× shifts)`,
        `Probability: ${trend.probability}. Formula/Rule: ${trend.importantFormula}. Pattern Tip: ${trend.examTip}`,
      ),
    );
  }

  // 4. Current Affairs Database
  for (const item of CURRENT_AFFAIRS) {
    chunks.push(
      makeChunk(
        `ca_${item.id}`,
        'Current Affairs',
        'General Awareness',
        item.category,
        `${item.title} (${item.month})`,
        `${item.summary}\nExam Angle: ${item.examAngle}`,
      ),
    );
  }

  for (const q of DAILY_CA_QUIZ) {
    chunks.push(
      makeChunk(
        `caq_${q.id}`,
        'Current Affairs',
        'General Awareness',
        q.topic,
        `Current Affairs Fact: ${q.topic}`,
        `Question: ${q.prompt}\nAnswer: ${q.options[q.correctIndex]}\nExplanation: ${q.explanation}`,
      ),
    );
  }

  // 5. Topic Revision Sets (chapter summaries)
  for (const set of TOPIC_REVISION_SETS) {
    chunks.push(
      makeChunk(
        `rev_${set.id}`,
        'Revision Set',
        set.subject,
        set.searchKeyword,
        set.title,
        `Weightage: ${set.weightage}. Tier-1 Yield: ${set.tier1Yield}. Sprint Target: ${set.sprintTarget}. Key Recap: ${set.recapHint}`,
      ),
    );
  }

  // 6. Publicly available PYQ patterns & original practice bank
  for (const q of PYQ_BANK) {
    chunks.push(
      makeChunk(
        `pyq_${q.id}`,
        'PYQ',
        q.subject,
        q.topic,
        `${q.subject} · ${q.topic} (${q.year})`,
        `Question: ${q.question}\nCorrect Answer: ${q.options[q.correctIndex]}\nExplanation: ${q.explanation}\nShortcut: ${q.shortcut}\nConcept Tags: ${(q.tags ?? []).join(', ')}`,
      ),
    );
  }

  return chunks;
})();

// Precompute IDF weights for fast BM25-like lexical scoring
const DOC_COUNT = KNOWLEDGE_CHUNKS.length;
const IDF_MAP = new Map<string, number>();
for (const chunk of KNOWLEDGE_CHUNKS) {
  for (const tok of chunk.tokens) {
    IDF_MAP.set(tok, (IDF_MAP.get(tok) ?? 0) + 1);
  }
}
for (const [tok, df] of IDF_MAP.entries()) {
  IDF_MAP.set(tok, Math.log(1 + (DOC_COUNT - df + 0.5) / (df + 0.5)));
}

// High-yield priority notes index for embedding warm-up (keeps warm-up fast and light)
const PRIORITY_CHUNK_IDS = new Set<string>(
  KNOWLEDGE_CHUNKS.filter((c) => c.sourceType !== 'PYQ').map((c) => c.id),
);

// Caches
const chunkEmbeddingCache = new Map<string, number[]>();
const queryEmbeddingCache = new Map<string, number[]>();
let warmupStarted = false;
let warmupComplete = false;

interface CachedTutorAnswer {
  fullText: string;
  meta: {
    retrievedSources: Array<{
      id: string;
      sourceType: KnowledgeSourceType;
      subject: string;
      topic: string;
      title: string;
      score: number;
    }>;
    hasRelevantContext: boolean;
    complexity: 'simple' | 'medium' | 'complex';
    recommendedNextTopic: string;
    relatedQuestions: RelatedPracticeRef[];
  };
  createdAt: number;
}

const RESPONSE_CACHE = new Map<string, CachedTutorAnswer>();
const MAX_RESPONSE_CACHE = 250;
const RESPONSE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function makeCacheKey(query: string, subject: string): string {
  return `${normalizeText(subject)}::${normalizeText(query)}`;
}

export function getCachedAnswer(query: string, subject: string): CachedTutorAnswer | null {
  const key = makeCacheKey(query, subject);
  const entry = RESPONSE_CACHE.get(key);
  if (!entry) return null;
  if (Date.now() - entry.createdAt > RESPONSE_CACHE_TTL_MS) {
    RESPONSE_CACHE.delete(key);
    return null;
  }
  // Touch for LRU ordering
  RESPONSE_CACHE.delete(key);
  RESPONSE_CACHE.set(key, entry);
  return entry;
}

export function setCachedAnswer(
  query: string,
  subject: string,
  value: Omit<CachedTutorAnswer, 'createdAt'>,
): void {
  const key = makeCacheKey(query, subject);
  if (RESPONSE_CACHE.size >= MAX_RESPONSE_CACHE) {
    const oldestKey = RESPONSE_CACHE.keys().next().value;
    if (oldestKey) RESPONSE_CACHE.delete(oldestKey);
  }
  RESPONSE_CACHE.set(key, { ...value, createdAt: Date.now() });
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Asynchronous non-blocking embedding warm-up using gemini-embedding-2
export async function warmupKnowledgeEmbeddings(ai: GoogleGenAI | null): Promise<void> {
  if (warmupStarted || !ai) return;
  warmupStarted = true;
  try {
    const targets = KNOWLEDGE_CHUNKS.filter((c) => PRIORITY_CHUNK_IDS.has(c.id));
    const concurrency = 6;
    let consecutiveFailures = 0;

    for (let i = 0; i < targets.length; i += concurrency) {
      const batch = targets.slice(i, i + concurrency);
      const results = await Promise.allSettled(
        batch.map(async (chunk) => {
          const text = `${chunk.title}\n${chunk.topic}\n${chunk.content.slice(0, 600)}`;
          const result = await ai.models.embedContent({
            model: 'gemini-embedding-2',
            contents: text,
          });
          const vals = result.embeddings?.[0]?.values;
          if (Array.isArray(vals) && vals.length > 0) {
            chunkEmbeddingCache.set(chunk.id, vals);
            return true;
          }
          return false;
        }),
      );
      const batchSucceeded = results.some((r) => r.status === 'fulfilled' && r.value);
      if (batchSucceeded) {
        consecutiveFailures = 0;
      } else {
        consecutiveFailures += 1;
        if (consecutiveFailures >= 2) {
          console.warn('[Oceanous KB] Stopping embedding warm-up after repeated errors.');
          break;
        }
      }
    }
    warmupComplete = chunkEmbeddingCache.size > 0;
    console.log(
      `[Oceanous KB] Preloaded ${KNOWLEDGE_CHUNKS.length} knowledge items and cached ${chunkEmbeddingCache.size} semantic embeddings.`,
    );
  } catch (err) {
    // Graceful degradation: hybrid search seamlessly falls back to fast lexical BM25 ranking
    console.warn(
      '[Oceanous KB] Semantic embedding warm-up skipped:',
      err instanceof Error ? err.message : String(err),
    );
  }
}

interface LexicalScoreResult {
  score: number;
  matchedTokens: number;
  exactPhraseHit: boolean;
}

function scoreLexical(
  chunk: KnowledgeChunk,
  queryTokens: Set<string>,
  queryLower: string,
  preferredSubject: string,
): LexicalScoreResult {
  let score = 0;
  let matchedTokens = 0;
  const titleTokens = tokenize(chunk.title).tokens;
  const topicTokens = tokenize(chunk.topic).tokens;

  for (const tok of queryTokens) {
    const idf = IDF_MAP.get(tok) ?? 1;
    const tf = chunk.tokenFreq.get(tok) ?? 0;
    if (tf > 0) {
      matchedTokens += 1;
      score += idf * (1 + Math.min(2, tf) * 0.45);
    }
    if (titleTokens.has(tok)) score += idf * 1.4;
    if (topicTokens.has(tok)) score += idf * 1.2;
  }

  // Exact substring bonus for key phrases (formulas, amendments, idioms, etc.)
  const exactPhraseHit =
    queryLower.length >= 6 &&
    queryTokens.size >= 1 &&
    chunk.searchText.toLowerCase().includes(queryLower);
  if (exactPhraseHit) {
    score += 4.5;
  }

  // Gentle subject affinity boost when user specifies a subject
  if (
    preferredSubject &&
    preferredSubject !== 'All' &&
    preferredSubject !== 'SSC CHSL Tier-1' &&
    chunk.subject.toLowerCase() === preferredSubject.toLowerCase()
  ) {
    score *= 1.18;
  }

  return { score, matchedTokens, exactPhraseHit };
}

export function classifyComplexity(query: string): 'simple' | 'medium' | 'complex' {
  const lower = query.toLowerCase();
  const wordCount = query.trim().split(/\s+/).length;
  const complexSignals = [
    'step by step', 'prove', 'derive', 'compare', 'difference between', 'plan',
    'chapter', 'summarize', 'summary', 'analyze', 'mistake', 'generate', 'quiz',
    'multiple', 'trigonometry', 'geometry', 'compound interest', 'mensuration',
  ];
  const hasComplexSignal = complexSignals.some((s) => lower.includes(s));
  if (wordCount > 24 || (hasComplexSignal && wordCount > 10)) return 'complex';
  if (wordCount > 10 || hasComplexSignal) return 'medium';
  return 'simple';
}

function getNextRecommendedTopic(subject: string, currentTopic: string): string {
  const subjEntry = SSC_CHSL_SYLLABUS.find(
    (s) => s.id.toLowerCase() === subject.toLowerCase() || s.officialTitle.toLowerCase() === subject.toLowerCase(),
  );
  if (!subjEntry || subjEntry.topics.length === 0) {
    return 'High-Weightage SSC CHSL Mixed Sprint (Formula & Grammar Recap)';
  }
  const idx = subjEntry.topics.findIndex((t) =>
    t.topic.toLowerCase().includes(currentTopic.toLowerCase().split(' ')[0] || '___'),
  );
  const next = subjEntry.topics[(idx + 1) % subjEntry.topics.length];
  return `${subjEntry.id}: ${next.topic} (${next.avgQuestionsInTier1})`;
}

async function getQueryEmbeddingWithTimeout(
  ai: GoogleGenAI | null,
  query: string,
  timeoutMs = 750,
): Promise<number[] | null> {
  if (!ai || !warmupComplete || chunkEmbeddingCache.size === 0) return null;
  const key = normalizeText(query);
  const cached = queryEmbeddingCache.get(key);
  if (cached) return cached;

  try {
    const embedPromise = ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents: [query.slice(0, 600)],
    });
    const timeoutPromise = new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), timeoutMs),
    );
    const result = await Promise.race([embedPromise, timeoutPromise]);
    if (!result || !('embeddings' in result)) return null;
    const vec = result.embeddings?.[0]?.values;
    if (Array.isArray(vec) && vec.length > 0) {
      if (queryEmbeddingCache.size > 500) {
        const firstKey = queryEmbeddingCache.keys().next().value;
        if (firstKey) queryEmbeddingCache.delete(firstKey);
      }
      queryEmbeddingCache.set(key, vec);
      return vec;
    }
    return null;
  } catch {
    return null;
  }
}

export async function retrieveKnowledge(
  query: string,
  subject: string,
  ai: GoogleGenAI | null,
  topK = 5,
): Promise<KnowledgeRetrievalResult> {
  const queryLower = normalizeText(query);
  const { tokens: queryTokens } = tokenize(query);

  // Instant cached or timeout-guarded query embedding for semantic search
  const queryVec = await getQueryEmbeddingWithTimeout(ai, query, 750);
  const usedEmbeddings = Boolean(queryVec && chunkEmbeddingCache.size > 0);

  // Compute raw lexical & semantic scores
  const lexicalScores = KNOWLEDGE_CHUNKS.map((chunk) => ({
    chunk,
    lexResult: scoreLexical(chunk, queryTokens, queryLower, subject),
  }));

  const maxLex = Math.max(0.0001, ...lexicalScores.map((x) => x.lexResult.score));

  const ranked = lexicalScores
    .map(({ chunk, lexResult }) => {
      const lex = lexResult.score;
      const lexNorm = lex > 0 ? Math.min(1, lex / maxLex) : 0;
      let semScore = 0;
      if (queryVec) {
        const chunkVec = chunkEmbeddingCache.get(chunk.id);
        if (chunkVec) {
          semScore = Math.max(0, cosineSimilarity(queryVec, chunkVec));
        }
      }

      // Weighted hybrid fusion (preserves exact term matches while capturing semantic intent)
      const combined = usedEmbeddings
        ? semScore * 0.58 + lexNorm * 0.42
        : lexNorm;

      return {
        chunk,
        rawLex: lex,
        matchedTokens: lexResult.matchedTokens,
        exactPhraseHit: lexResult.exactPhraseHit,
        semScore,
        score: Number(combined.toFixed(4)),
        matchMode: (usedEmbeddings && semScore > 0.35
          ? lex > 0
            ? 'hybrid'
            : 'semantic'
          : 'lexical') as 'hybrid' | 'semantic' | 'lexical',
      };
    })
    .filter((item) => item.rawLex >= 1.8 || item.semScore >= 0.54)
    .sort((a, b) => b.score - a.score);

  const topItems = ranked.slice(0, topK);
  const topScore = topItems[0]?.score ?? 0;
  const top = topItems[0];
  const hasStrongLex =
    Boolean(top) &&
    top.rawLex >= 3.2 &&
    (top.matchedTokens >= 2 || queryTokens.size <= 2 || top.exactPhraseHit);
  const hasMultiTokenLex =
    Boolean(top) && top.matchedTokens >= 2 && top.rawLex >= 2.2;
  const hasStrongSem = Boolean(top) && top.semScore >= 0.62;
  const hasRelevantContext = Boolean(top) && (hasStrongLex || hasMultiTokenLex || hasStrongSem);

  // Pull up to 3 related practice questions from the trusted Oceanous PYQ Bank
  const relatedQuestions: RelatedPracticeRef[] = [];
  if (hasRelevantContext) {
    const primaryTopic = topItems[0].chunk.topic.toLowerCase().split(' ')[0];
    const primarySubject = topItems[0].chunk.subject;
    const matchedPyqs = PYQ_BANK.filter(
      (q) =>
        q.subject === primarySubject &&
        (q.topic.toLowerCase().includes(primaryTopic) ||
          (q.tags ?? []).some((tag) => queryLower.includes(tag.toLowerCase()))),
    );
    const pool = matchedPyqs.length > 0 ? matchedPyqs : PYQ_BANK.filter((q) => q.subject === primarySubject);
    for (const q of pool.slice(0, 3)) {
      relatedQuestions.push({
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        question: q.question,
        shortcut: q.shortcut,
        repeatFrequency: q.repeatFrequency,
      });
    }
  }

  const recommendedNextTopic = hasRelevantContext
    ? getNextRecommendedTopic(topItems[0].chunk.subject, topItems[0].chunk.topic)
    : 'Review the 4 official SSC CHSL subjects in the Subjects Hub.';

  return {
    chunks: topItems.map((item) => ({
      id: item.chunk.id,
      sourceType: item.chunk.sourceType,
      subject: item.chunk.subject,
      topic: item.chunk.topic,
      title: item.chunk.title,
      content: item.chunk.content,
      score: item.score,
      matchMode: item.matchMode,
    })),
    hasRelevantContext,
    topScore,
    usedEmbeddings,
    relatedQuestions,
    recommendedNextTopic,
  };
}

// Instant autocomplete suggestions while typing (<5ms)
export function getInstantSuggestions(rawQuery: string, subject = 'All', limit = 6): SearchSuggestion[] {
  const clean = normalizeText(rawQuery);
  if (!clean) {
    // Default high-value suggestions
    const defaults: SearchSuggestion[] = [
      {
        title: 'Reciprocal Powers Ladder (x + 1/x)',
        query: 'Explain reciprocal powers shortcut when x + 1/x = k',
        subject: 'Quantitative Aptitude',
        sourceType: 'Formula',
      },
      {
        title: 'No sooner...than vs Hardly...when',
        query: 'Explain No sooner than and Hardly when inversion rule',
        subject: 'English',
        sourceType: 'Grammar Rule',
      },
      {
        title: 'Clock Angle & Century Odd Days',
        query: 'Teach the fastest clock angle and calendar odd days trick',
        subject: 'Reasoning',
        sourceType: 'Reasoning Trick',
      },
      {
        title: 'Constitutional Parts & Schedules',
        query: 'Summarize important Constitutional Parts, Schedules and Amendments',
        subject: 'General Awareness',
        sourceType: 'GK Note',
      },
      {
        title: 'MP to CP Direct Discount Ratio',
        query: 'Solve Marked Price and Discount questions using CP/MP ratio',
        subject: 'Quantitative Aptitude',
        sourceType: 'Formula',
      },
      {
        title: 'Subject-Verb Agreement Connectors',
        query: 'Explain subject-verb agreement with as well as and neither nor',
        subject: 'English',
        sourceType: 'Grammar Rule',
      },
    ];
    return defaults.slice(0, limit);
  }

  const { tokens } = tokenize(clean);
  const scored = KNOWLEDGE_CHUNKS.filter((c) => c.sourceType !== 'PYQ')
    .map((chunk) => ({
      chunk,
      score: scoreLexical(chunk, tokens, clean, subject).score,
    }))
    .filter((x) => x.score > 0.6)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  return scored.map(({ chunk }) => ({
    title: chunk.title,
    query:
      chunk.sourceType === 'Formula'
        ? `Explain and show a step-by-step example for ${chunk.title}`
        : chunk.sourceType === 'Grammar Rule'
          ? `Explain the English grammar rule: ${chunk.title}`
          : chunk.sourceType === 'Reasoning Trick'
            ? `Teach the Reasoning trick for ${chunk.title}`
            : `Summarize ${chunk.topic}: ${chunk.title}`,
    subject: chunk.subject,
    sourceType: chunk.sourceType,
  }));
}

export function getKnowledgeStats() {
  return {
    totalChunks: KNOWLEDGE_CHUNKS.length,
    cachedEmbeddings: chunkEmbeddingCache.size,
    embeddingsReady: warmupComplete,
    cachedResponses: RESPONSE_CACHE.size,
  };
}
