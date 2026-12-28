import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Copy,
  History,
  Mic,
  MicOff,
  Plus,
  Send,
  Share2,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { SafeMarkdown } from '../ui/SafeMarkdown';
import type { TutorChatRecord } from '../../lib/firebase';

export interface RetrievedSource {
  id: string;
  sourceType: string;
  subject: string;
  topic: string;
  title: string;
  score: number;
  matchMode?: 'hybrid' | 'semantic' | 'lexical';
}

export interface RelatedPracticeRef {
  id: string;
  subject: string;
  topic: string;
  question: string;
  shortcut: string;
  repeatFrequency: number;
}

export interface StreamSuggestion {
  title: string;
  query: string;
  subject: string;
  sourceType: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  subject: string;
  text: string;
  streaming?: boolean;
  statusNote?: string;
  cacheHit?: boolean;
  usedEmbeddings?: boolean;
  latencyMs?: number;
  retrievalMs?: number;
  sources?: RetrievedSource[];
  relatedQuestions?: RelatedPracticeRef[];
  recommendedNextTopic?: string;
  error?: boolean;
  createdAt: number;
}

interface BookmarkedAnswer {
  id: string;
  subject: string;
  question: string;
  answer: string;
  createdAt: number;
}

interface FastTutorStreamPanelProps {
  initialPrompt?: { question: string; subject: string } | null;
  tutorHistory: TutorChatRecord[];
  onSaveTutorChat: (entry: {
    subject: string;
    question: string;
    explanation: string;
    shortcutTrick: string;
  }) => Promise<void>;
}

const RECENT_KEY = 'oceanous_tutor_recent_v1';
const BOOKMARKS_KEY = 'oceanous_tutor_bookmarks_v1';

const CAPABILITY_CHIPS = [
  {
    label: 'Step-by-Step Maths',
    subject: 'Quantitative Aptitude',
    query: 'Explain reciprocal powers shortcut when x + 1/x = 4 step by step to find x⁴ + 1/x⁴',
  },
  {
    label: 'English Grammar Rule',
    subject: 'English',
    query: 'Explain the difference between No sooner...than and Hardly...when with examples',
  },
  {
    label: 'Reasoning Trick',
    subject: 'Reasoning',
    query: 'Teach the fastest trick for Clock Angle and Dice opposite faces questions',
  },
  {
    label: 'GK Chapter Summary',
    subject: 'General Awareness',
    query: 'Summarize important Constitutional Parts, Schedules, and 8 Classical Dances of India',
  },
  {
    label: 'Discount Shortcut',
    subject: 'Quantitative Aptitude',
    query: 'Explain the direct MP to CP ratio formula for Profit and Discount problems',
  },
  {
    label: 'Recommend Next Lesson',
    subject: 'All',
    query: 'Based on high-weightage SSC CHSL syllabus topics, what should I revise next?',
  },
];

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota failure
  }
}

function formatLatency(ms?: number): string {
  if (!ms || ms <= 0) return '';
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

// Type-safe wrapper for browser Web Speech API
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: { results: ArrayLike<{ 0?: { transcript?: string } }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export function FastTutorStreamPanel({
  initialPrompt,
  tutorHistory,
  onSaveTutorChat,
}: FastTutorStreamPanelProps) {
  const [subject, setSubject] = useState(initialPrompt?.subject || 'All');
  const [input, setInput] = useState(initialPrompt?.question || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);

  // Instant suggestions
  const [suggestions, setSuggestions] = useState<StreamSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Recent searches & Bookmarks
  const [recentSearches, setRecentSearches] = useState<string[]>(() =>
    readJsonStorage<string[]>(RECENT_KEY, []),
  );
  const [bookmarks, setBookmarks] = useState<BookmarkedAnswer[]>(() =>
    readJsonStorage<BookmarkedAnswer[]>(BOOKMARKS_KEY, []),
  );
  const [showBookmarks, setShowBookmarks] = useState(false);

  // Action feedback states
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharedId, setSharedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Voice input
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputBoxRef = useRef<HTMLDivElement | null>(null);
  const autoAskedRef = useRef<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Scroll softly as new streamed text arrives
  useEffect(() => {
    if (messages.length > 0) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isStreaming]);

  // Close suggestions dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (inputBoxRef.current && !inputBoxRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Stop speech synthesis on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Instant debounced suggestions while typing (80ms)
  useEffect(() => {
    if (!showSuggestions) return;
    const handle = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ q: input.trim(), subject });
        const resp = await fetch(`/api/ai/tutor/suggest?${params.toString()}`);
        if (!resp.ok) return;
        const data = (await resp.json()) as { suggestions?: StreamSuggestion[] };
        setSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
      } catch {
        // ignore autocomplete errors silently
      }
    }, 80);
    return () => window.clearTimeout(handle);
  }, [input, subject, showSuggestions]);

  const recordRecentSearch = useCallback((q: string) => {
    const clean = q.trim();
    if (clean.length < 3) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      writeJsonStorage(RECENT_KEY, next);
      return next;
    });
  }, []);

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((m) => (m.streaming ? { ...m, streaming: false, statusNote: 'Stopped' } : m)),
    );
  }, []);

  const sendQuestion = useCallback(
    async (rawQuestion: string, targetSubject?: string) => {
      const cleanQ = rawQuestion.trim();
      if (cleanQ.length < 2) {
        showToast('Please enter at least 2 characters.');
        return;
      }
      const chosenSubject = targetSubject || subject;

      // Cancel any prior active stream
      if (abortRef.current) {
        abortRef.current.abort();
      }

      setShowSuggestions(false);
      setInput('');
      recordRecentSearch(cleanQ);

      const userMsgId = `u_${Date.now()}`;
      const aiMsgId = `a_${Date.now() + 1}`;
      const historyPayload = messages
        .filter((m) => !m.error && m.text.trim().length > 0)
        .slice(-4)
        .map((m) => ({ role: m.role, text: m.text.slice(0, 800) }));

      setMessages((prev) => [
        ...prev,
        {
          id: userMsgId,
          role: 'user',
          subject: chosenSubject,
          text: cleanQ,
          createdAt: Date.now(),
        },
        {
          id: aiMsgId,
          role: 'assistant',
          subject: chosenSubject,
          text: '',
          streaming: true,
          statusNote: 'Searching Oceanous knowledge base…',
          createdAt: Date.now(),
        },
      ]);

      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const startMs = performance.now();

      try {
        const resp = await fetch('/api/ai/tutor/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            question: cleanQ,
            subject: chosenSubject,
            history: historyPayload,
          }),
        });

        if (!resp.ok || !resp.body) {
          let errText = 'Unable to connect to Oceanous AI Tutor.';
          try {
            const errJson = await resp.json();
            if (errJson?.error) errText = String(errJson.error);
          } catch {
            // fallback error message
          }
          throw new Error(errText);
        }

        const reader = resp.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let currentEvent = 'message';
        let firstTokenSeen = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const rawLine of lines) {
            const line = rawLine.trimEnd();
            if (!line) {
              currentEvent = 'message';
              continue;
            }
            if (line.startsWith('event:')) {
              currentEvent = line.slice(6).trim();
              continue;
            }
            if (!line.startsWith('data:')) continue;
            const dataRaw = line.slice(5).trim();
            if (!dataRaw) continue;

            let payload: Record<string, unknown>;
            try {
              payload = JSON.parse(dataRaw) as Record<string, unknown>;
            } catch {
              continue;
            }

            if (currentEvent === 'meta') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        statusNote: payload.cacheHit
                          ? 'Instant cached match…'
                          : 'Streaming grounded answer…',
                        cacheHit: Boolean(payload.cacheHit),
                        usedEmbeddings: Boolean(payload.usedEmbeddings),
                        retrievalMs: Number(payload.retrievalMs) || undefined,
                        sources: Array.isArray(payload.retrievedSources)
                          ? (payload.retrievedSources as RetrievedSource[])
                          : [],
                        relatedQuestions: Array.isArray(payload.relatedQuestions)
                          ? (payload.relatedQuestions as RelatedPracticeRef[])
                          : [],
                        recommendedNextTopic:
                          typeof payload.recommendedNextTopic === 'string'
                            ? payload.recommendedNextTopic
                            : undefined,
                      }
                    : m,
                ),
              );
            } else if (currentEvent === 'delta') {
              const deltaText = typeof payload.text === 'string' ? payload.text : '';
              if (!deltaText) continue;
              if (!firstTokenSeen) {
                firstTokenSeen = true;
              }
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        text: m.text + deltaText,
                        statusNote: undefined,
                      }
                    : m,
                ),
              );
            } else if (currentEvent === 'done') {
              const serverTotal = Number(payload.totalMs);
              const measured = Number.isFinite(serverTotal) && serverTotal > 0
                ? serverTotal
                : Math.round(performance.now() - startMs);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        streaming: false,
                        statusNote: undefined,
                        latencyMs: measured,
                        cacheHit: Boolean(payload.cacheHit ?? m.cacheHit),
                      }
                    : m,
                ),
              );
            } else if (currentEvent === 'error') {
              const msg =
                typeof payload.error === 'string'
                  ? payload.error
                  : 'An error occurred while generating the response.';
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === aiMsgId
                    ? {
                        ...m,
                        streaming: false,
                        statusNote: undefined,
                        error: true,
                        text: msg,
                      }
                    : m,
                ),
              );
            }
          }
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Unable to reach Oceanous AI Tutor.';
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? {
                  ...m,
                  streaming: false,
                  statusNote: undefined,
                  error: true,
                  text: message,
                }
              : m,
          ),
        );
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
        setIsStreaming(false);
      }
    },
    [subject, messages, recordRecentSearch, showToast],
  );

  // Sync incoming prompt from Subjects / PYQ pages
  useEffect(() => {
    if (
      initialPrompt?.question &&
      initialPrompt.question !== autoAskedRef.current
    ) {
      autoAskedRef.current = initialPrompt.question;
      setSubject(initialPrompt.subject || 'All');
      setInput(initialPrompt.question);
    }
  }, [initialPrompt]);

  const handleToggleVoiceInput = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechCtor) {
      showToast('Voice input is not supported in this browser.');
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim();
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
          showToast('Voice captured');
        }
      };
      rec.onerror = () => {
        setIsListening(false);
        showToast('Could not capture voice. Please try again.');
      };
      rec.onend = () => {
        setIsListening(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
      showToast('Voice input unavailable.');
    }
  };

  const handleSpeak = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showToast('Voice output is not supported in this browser.');
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleanText = msg.text.replace(/[#*`>$_~]/g, ' ').replace(/\s+/g, ' ').trim();
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'en-IN';
    utter.rate = 1.02;
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.text);
      setCopiedId(msg.id);
      showToast('Answer copied');
      window.setTimeout(() => setCopiedId((p) => (p === msg.id ? null : p)), 1800);
    } catch {
      showToast('Copy failed.');
    }
  };

  const handleShare = async (msg: ChatMessage, questionText: string) => {
    const shareText = `Oceanous SSC CHSL Tutor\nQ: ${questionText}\n\n${msg.text}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Oceanous AI Tutor Answer', text: shareText });
      } else {
        await navigator.clipboard.writeText(shareText);
        showToast('Formatted answer copied to share');
      }
      setSharedId(msg.id);
      window.setTimeout(() => setSharedId((p) => (p === msg.id ? null : p)), 1800);
    } catch {
      // ignore user-cancelled share sheet
    }
  };

  const handleBookmark = async (msg: ChatMessage, questionText: string) => {
    const exists = bookmarks.some((b) => b.id === msg.id);
    if (exists) {
      const next = bookmarks.filter((b) => b.id !== msg.id);
      setBookmarks(next);
      writeJsonStorage(BOOKMARKS_KEY, next);
      showToast('Bookmark removed');
      return;
    }

    const entry: BookmarkedAnswer = {
      id: msg.id,
      subject: msg.subject,
      question: questionText,
      answer: msg.text,
      createdAt: Date.now(),
    };
    const next = [entry, ...bookmarks].slice(0, 40);
    setBookmarks(next);
    writeJsonStorage(BOOKMARKS_KEY, next);
    showToast('Answer bookmarked');

    try {
      await onSaveTutorChat({
        subject: msg.subject,
        question: questionText,
        explanation: msg.text.slice(0, 2000),
        shortcutTrick: msg.recommendedNextTopic || 'Grounded in Oceanous KB',
      });
    } catch {
      // local bookmark already saved
    }
  };

  const getPrecedingQuestion = (msgIndex: number): string => {
    for (let i = msgIndex - 1; i >= 0; i--) {
      if (messages[i].role === 'user') return messages[i].text;
    }
    return 'SSC CHSL Revision Query';
  };

  const handleNewChat = () => {
    stopStreaming();
    setMessages([]);
    setInput('');
  };

  return (
    <div className="space-y-5">
      {/* Subtle floating toast */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[var(--text-primary)] text-[var(--bg-surface)] text-xs font-medium shadow-[0_12px_36px_rgba(0,0,0,0.18)]"
          >
            {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Toolbar: Subject Filter + Bookmarks + New Chat */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', 'Quantitative Aptitude', 'English', 'Reasoning', 'General Awareness'] as const).map(
            (subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => setSubject(subj)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all duration-400 ${
                  subject === subj
                    ? 'ocean-btn-gold-active'
                    : 'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)]'
                }`}
              >
                {subj === 'Quantitative Aptitude'
                  ? 'Maths'
                  : subj === 'General Awareness'
                    ? 'GK & CA'
                    : subj}
              </button>
            ),
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBookmarks((v) => !v)}
            className="px-3.5 py-1.5 rounded-full text-xs ocean-btn-outline inline-flex items-center gap-1.5"
          >
            <Bookmark className="w-3.5 h-3.5 text-[var(--accent-gold)]" strokeWidth={1.35} />
            Saved ({bookmarks.length})
          </button>
          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="px-3.5 py-1.5 rounded-full text-xs ocean-btn-outline inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.35} />
              New Chat
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Saved Bookmarks Panel */}
      <AnimatePresence>
        {showBookmarks && (
          <motion.section
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="ocean-glass p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Bookmarked Tutor Answers
              </h2>
              <button
                type="button"
                onClick={() => setShowBookmarks(false)}
                className="text-xs text-[var(--text-caption)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
            {bookmarks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No bookmarked answers yet. Click Bookmark on any AI response to save it here.
              </p>
            ) : (
              <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
                {bookmarks.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-2xl bg-[var(--bg-section)] border border-[var(--border-hairline)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                        {b.subject}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = bookmarks.filter((item) => item.id !== b.id);
                          setBookmarks(next);
                          writeJsonStorage(BOOKMARKS_KEY, next);
                        }}
                        aria-label="Remove bookmark"
                        className="text-[var(--text-caption)] hover:text-[var(--status-danger)]"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.35} />
                      </button>
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {b.question}
                    </div>
                    <SafeMarkdown content={b.answer.slice(0, 420) + (b.answer.length > 420 ? '…' : '')} />
                    <button
                      type="button"
                      onClick={() => {
                        setShowBookmarks(false);
                        void sendQuestion(b.question, b.subject);
                      }}
                      className="text-[11px] font-medium text-[var(--accent-gold-text)] hover:text-[var(--accent-gold-hover)]"
                    >
                      Re-open full answer →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Main Chat Canvas */}
      <div className="ocean-glass-elevated p-5 sm:p-8 space-y-6 min-h-[380px] flex flex-col justify-between">
        {/* Conversation Area or Empty Luxury Welcome State */}
        <div className="space-y-6 flex-1">
          {messages.length === 0 ? (
            <div className="py-6 sm:py-10 text-center space-y-6 max-w-2xl mx-auto">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--bg-section)] border border-[var(--border-hairline)] text-xs font-mono text-[var(--accent-gold-text)]">
                <Zap className="w-3.5 h-3.5 text-[var(--accent-gold)]" strokeWidth={1.35} />
                Ultra-Fast Mode · Grounded in Oceanous SSC CHSL KB
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                  Ask anything from your SSC CHSL syllabus
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  Instant answers grounded strictly in official syllabus, publicly available PYQ
                  patterns, Formula Library, Grammar Rules, Reasoning Tricks, GK Notes &amp; Current
                  Affairs.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-left">
                {CAPABILITY_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setSubject(chip.subject);
                      void sendQuestion(chip.query, chip.subject);
                    }}
                    className="group p-4 rounded-2xl bg-[var(--bg-section)] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] hover:bg-[var(--bg-surface)] transition-all duration-400 space-y-1 text-left"
                  >
                    <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold-text)] transition-colors duration-400">
                      {chip.label}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] line-clamp-2">
                      {chip.query}
                    </div>
                  </button>
                ))}
              </div>

              {recentSearches.length > 0 && (
                <div className="pt-2 space-y-2">
                  <div className="flex items-center justify-center gap-2 text-[11px] font-mono text-[var(--text-caption)]">
                    <History className="w-3 h-3" strokeWidth={1.35} />
                    <span>Recent Searches</span>
                    <button
                      type="button"
                      onClick={() => {
                        setRecentSearches([]);
                        writeJsonStorage(RECENT_KEY, []);
                      }}
                      className="hover:text-[var(--text-primary)] ml-1"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {recentSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => void sendQuestion(item)}
                        className="px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs text-[var(--text-secondary)] hover:border-[var(--accent-gold)] hover:text-[var(--text-primary)] transition-all duration-400 max-w-xs truncate"
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg, idx) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] sm:max-w-[75%] rounded-[24px] rounded-tr-md bg-[var(--bg-section)] border border-[var(--border-hairline)] px-5 py-3.5 text-sm text-[var(--text-primary)] leading-relaxed shadow-[0_6px_24px_rgba(0,0,0,0.03)]">
                        <div className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--accent-gold-text)] mb-1">
                          {msg.subject}
                        </div>
                        {msg.text}
                      </div>
                    </div>
                  );
                }

                const questionText = getPrecedingQuestion(idx);
                const isBookmarked = bookmarks.some((b) => b.id === msg.id);

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-card)] p-5 sm:p-7 shadow-[var(--shadow-luxury)] relative overflow-hidden space-y-4"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-5 bottom-5 w-[2px] rounded-full bg-[var(--accent-gold)]"
                    />

                    {/* Answer Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pl-2">
                      <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-gold-text)]">
                        <Sparkles className="w-3.5 h-3.5 text-[var(--accent-gold)]" strokeWidth={1.35} />
                        <span>Oceanous AI Tutor</span>
                        {msg.cacheHit && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-section)] border border-[var(--accent-gold-light)] text-[10px]">
                            Instant Cache
                          </span>
                        )}
                        {!msg.cacheHit && msg.usedEmbeddings && (
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg-section)] border border-[var(--border-hairline)] text-[10px] text-[var(--text-secondary)]">
                            Semantic Match
                          </span>
                        )}
                      </div>

                      {(msg.latencyMs || msg.streaming) && (
                        <div className="text-[11px] font-mono text-[var(--text-caption)] inline-flex items-center gap-1.5">
                          <Clock className="w-3 h-3" strokeWidth={1.35} />
                          {msg.streaming
                            ? msg.statusNote || 'Streaming…'
                            : formatLatency(msg.latencyMs)}
                        </div>
                      )}
                    </div>

                    {/* Typing Indicator while waiting for first token */}
                    {msg.streaming && !msg.text && (
                      <div className="pl-2 py-2 flex items-center gap-3 text-xs text-[var(--text-muted)]">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] animate-pulse" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold-champagne)] animate-pulse [animation-delay:150ms]" />
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold-light)] animate-pulse [animation-delay:300ms]" />
                        </span>
                        <span>{msg.statusNote || 'Searching Oceanous knowledge base…'}</span>
                      </div>
                    )}

                    {/* Streamed Markdown & Mathematical Equations */}
                    {msg.text && (
                      <div className={`pl-2 ${msg.error ? 'text-[var(--status-danger)] text-sm' : ''}`}>
                        {msg.error ? (
                          <p>{msg.text}</p>
                        ) : (
                          <>
                            <SafeMarkdown content={msg.text} />
                            {msg.streaming && (
                              <span
                                aria-hidden="true"
                                className="inline-block w-1.5 h-4 ml-1 bg-[var(--accent-gold)] align-middle animate-pulse rounded-sm"
                              />
                            )}
                          </>
                        )}
                      </div>
                    )}

                    {/* Retrieved Oceanous Knowledge Sources */}
                    {!msg.error && msg.sources && msg.sources.length > 0 && (
                      <div className="pl-2 pt-3 border-t border-[var(--border-hairline)] space-y-2">
                        <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-caption)]">
                          Grounded Sources Retrieved ({msg.sources.length})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {msg.sources.slice(0, 4).map((src) => (
                            <span
                              key={src.id}
                              className="px-2.5 py-1 rounded-full bg-[var(--bg-section)] border border-[var(--border-hairline)] text-[11px] text-[var(--text-secondary)]"
                            >
                              <strong className="text-[var(--accent-gold-text)] font-medium">
                                {src.sourceType}
                              </strong>{' '}
                              · {src.title}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Answer Action Bar: Copy, Bookmark, Read Aloud, Share */}
                    {!msg.streaming && !msg.error && msg.text && (
                      <div className="pl-2 pt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleCopy(msg)}
                            className="px-3 py-1.5 rounded-full text-[11px] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all duration-400 inline-flex items-center gap-1.5"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-[var(--accent-gold)]" strokeWidth={1.5} />
                            ) : (
                              <Copy className="w-3 h-3" strokeWidth={1.35} />
                            )}
                            {copiedId === msg.id ? 'Copied' : 'Copy'}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleBookmark(msg, questionText)}
                            className="px-3 py-1.5 rounded-full text-[11px] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all duration-400 inline-flex items-center gap-1.5"
                          >
                            {isBookmarked ? (
                              <BookmarkCheck className="w-3 h-3 text-[var(--accent-gold)]" strokeWidth={1.5} />
                            ) : (
                              <Bookmark className="w-3 h-3" strokeWidth={1.35} />
                            )}
                            {isBookmarked ? 'Saved' : 'Bookmark'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleSpeak(msg)}
                            className="px-3 py-1.5 rounded-full text-[11px] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all duration-400 inline-flex items-center gap-1.5"
                          >
                            {speakingId === msg.id ? (
                              <VolumeX className="w-3 h-3 text-[var(--accent-gold)]" strokeWidth={1.5} />
                            ) : (
                              <Volume2 className="w-3 h-3" strokeWidth={1.35} />
                            )}
                            {speakingId === msg.id ? 'Stop Audio' : 'Listen'}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleShare(msg, questionText)}
                            className="px-3 py-1.5 rounded-full text-[11px] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all duration-400 inline-flex items-center gap-1.5"
                          >
                            {sharedId === msg.id ? (
                              <Check className="w-3 h-3 text-[var(--accent-gold)]" strokeWidth={1.5} />
                            ) : (
                              <Share2 className="w-3 h-3" strokeWidth={1.35} />
                            )}
                            Share
                          </button>
                        </div>

                        {msg.recommendedNextTopic && (
                          <button
                            type="button"
                            onClick={() =>
                              void sendQuestion(`Give me a quick revision summary of ${msg.recommendedNextTopic}`)
                            }
                            className="text-[11px] text-[var(--accent-gold-text)] hover:text-[var(--accent-gold-hover)] transition-colors duration-400"
                          >
                            Next: {msg.recommendedNextTopic.split('(')[0].trim()} →
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* Sticky Composer with Instant Suggestions Dropdown & Voice Input */}
        <div ref={inputBoxRef} className="relative pt-4 border-t border-[var(--border-hairline)]">
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18 }}
                className="absolute left-0 right-0 bottom-full mb-2 z-30 rounded-[20px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_18px_50px_rgba(0,0,0,0.09)] overflow-hidden"
              >
                <div className="px-4 py-2 text-[10px] font-mono uppercase tracking-[0.12em] text-[var(--text-caption)] bg-[var(--bg-section)] border-b border-[var(--border-hairline)]">
                  Instant Knowledge Base Suggestions
                </div>
                <div className="divide-y divide-[var(--border-hairline)] max-h-60 overflow-y-auto">
                  {suggestions.map((s, idx) => (
                    <button
                      key={`${s.title}-${idx}`}
                      type="button"
                      onClick={() => {
                        setSubject(s.subject);
                        void sendQuestion(s.query, s.subject);
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-[var(--bg-section)] transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {s.title}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">
                          {s.subject}
                        </div>
                      </div>
                      <span className="shrink-0 text-[10px] font-mono text-[var(--accent-gold-text)]">
                        {s.sourceType}
                      </span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-end gap-2 sm:gap-3"
          >
            <div className="flex-1 relative">
              <textarea
                rows={1}
                maxLength={1500}
                value={input}
                onFocus={() => setShowSuggestions(true)}
                onChange={(e) => {
                  setInput(e.target.value);
                  setShowSuggestions(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendQuestion(input);
                  }
                }}
                placeholder="Ask a doubt, formula, grammar rule, or reasoning trick…"
                className="w-full ocean-input rounded-[20px] pl-4 pr-11 py-3 text-sm resize-none leading-relaxed min-h-[48px] max-h-32"
              />
              <button
                type="button"
                onClick={handleToggleVoiceInput}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`absolute right-2.5 bottom-2.5 p-2 rounded-full transition-all duration-300 ${
                  isListening
                    ? 'bg-[var(--accent-gold)] text-white animate-pulse'
                    : 'text-[var(--text-muted)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-section)]'
                }`}
              >
                {isListening ? (
                  <MicOff className="w-4 h-4" strokeWidth={1.35} />
                ) : (
                  <Mic className="w-4 h-4" strokeWidth={1.35} />
                )}
              </button>
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={stopStreaming}
                className="px-4 sm:px-5 h-12 rounded-full ocean-btn-outline text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={input.trim().length < 2}
                className="px-4 sm:px-6 h-12 rounded-full ocean-btn-gold disabled:opacity-45 text-xs inline-flex items-center gap-1.5 shrink-0"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.35} />
                <span>Ask</span>
              </button>
            )}
          </form>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-caption)]">
            <span>Grounded in official SSC CHSL syllabus &amp; Oceanous knowledge base.</span>
            <span>Enter to send · Shift+Enter for newline</span>
          </div>
        </div>
      </div>

      {/* Synced Coach Notes from Firestore (if present) */}
      {tutorHistory.length > 0 && messages.length === 0 && (
        <section className="ocean-glass p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Previously Saved Coach Notes
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {tutorHistory.slice(0, 4).map((item, idx) => (
              <button
                key={item.id || idx}
                type="button"
                onClick={() => void sendQuestion(item.question, item.subject)}
                className="text-left p-4 rounded-2xl bg-[var(--bg-section)] border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] transition-all duration-400 space-y-1"
              >
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                  {item.subject}
                </div>
                <div className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                  {item.question}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
