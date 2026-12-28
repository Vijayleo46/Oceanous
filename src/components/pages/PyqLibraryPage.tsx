import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  Check,
  Clock,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getQuestionInsight,
  getQuestionMeta,
  getThreeSimilarQuestions,
  isHighYieldPyq,
  PYQ_BANK,
  TOPIC_REVISION_SETS,
  type Difficulty,
  type PyqQuestion,
} from '../../data/questions';
import { getRecapCardsForContext } from '../../data/studyContent';
import type { QuestionProgressRecord, SubjectName } from '../../lib/firebase';

export interface FocusTopicSeed {
  subject?: 'All' | SubjectName;
  topic?: string;
  questionId?: string;
  mostImportantOnly?: boolean;
  openRecap?: boolean;
  nonce?: number;
}

interface PyqLibraryPageProps {
  progressMap: Record<string, QuestionProgressRecord>;
  extraQuestions?: PyqQuestion[];
  initialFocusTopic?: FocusTopicSeed | null;
  onAttemptQuestion: (question: PyqQuestion, selectedIndex: number) => Promise<void>;
  onToggleBookmark: (question: PyqQuestion) => Promise<void>;
  onToggleFavourite?: (question: PyqQuestion) => Promise<void>;
  onAskAiTutor: (questionText: string, subject: string) => void;
}

type RevisionMode = 'all' | 'most-important' | 'high-weightage';

const SUBJECT_FILTERS: Array<{ value: 'All' | SubjectName; label: string }> = [
  { value: 'All', label: 'All Subjects' },
  { value: 'English', label: 'English' },
  { value: 'Reasoning', label: 'Reasoning' },
  { value: 'Quantitative Aptitude', label: 'Quantitative Aptitude' },
  { value: 'General Awareness', label: 'General Awareness' },
];

export function PyqLibraryPage({
  progressMap,
  extraQuestions = [],
  initialFocusTopic,
  onAttemptQuestion,
  onToggleBookmark,
  onAskAiTutor,
}: PyqLibraryPageProps) {
  const [subject, setSubject] = useState<'All' | SubjectName>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | Difficulty>('All');
  const [revisionMode, setRevisionMode] = useState<RevisionMode>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'focus' | 'list'>('focus');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [questionSeconds, setQuestionSeconds] = useState(0);
  const [showRecap, setShowRecap] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [timeTakenMap, setTimeTakenMap] = useState<Record<string, number>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const combinedBank = useMemo(() => [...extraQuestions, ...PYQ_BANK], [extraQuestions]);

  useEffect(() => {
    if (!initialFocusTopic) return;
    if (initialFocusTopic.subject) {
      setSubject(initialFocusTopic.subject);
    }
    if (initialFocusTopic.topic !== undefined) {
      setSearchTerm(initialFocusTopic.topic);
    }
    if (initialFocusTopic.mostImportantOnly !== undefined) {
      setRevisionMode(initialFocusTopic.mostImportantOnly ? 'most-important' : 'all');
    }
    if (initialFocusTopic.openRecap !== undefined) {
      setShowRecap(initialFocusTopic.openRecap);
    }
    setViewMode('focus');
    setCurrentIndex(0);
    setQuestionSeconds(0);
  }, [initialFocusTopic]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const list = combinedBank.filter((q) => {
      const meta = getQuestionMeta(q);
      if (subject !== 'All' && q.subject !== subject) return false;
      if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
      if (revisionMode === 'most-important' && q.repeatFrequency < 17) return false;
      if (revisionMode === 'high-weightage' && !isHighYieldPyq(q)) return false;
      if (
        term &&
        !q.question.toLowerCase().includes(term) &&
        !q.topic.toLowerCase().includes(term) &&
        !meta.subtopic.toLowerCase().includes(term) &&
        !q.formulaOrRule.toLowerCase().includes(term) &&
        !meta.tags.some((t) => t.toLowerCase().includes(term))
      ) {
        return false;
      }
      return true;
    });

    return [...list].sort((a, b) => b.repeatFrequency - a.repeatFrequency || b.year - a.year);
  }, [combinedBank, subject, difficultyFilter, revisionMode, searchTerm]);

  // Jump to specific questionId when seeded
  useEffect(() => {
    if (initialFocusTopic?.questionId && filtered.length > 0) {
      const idx = filtered.findIndex((q) => q.id === initialFocusTopic.questionId);
      if (idx >= 0) {
        setCurrentIndex(idx);
        setQuestionSeconds(0);
      }
    }
  }, [initialFocusTopic?.questionId, initialFocusTopic?.nonce, filtered]);

  // Keep index valid on filter changes
  useEffect(() => {
    if (currentIndex >= filtered.length) {
      setCurrentIndex(0);
    }
  }, [filtered.length, currentIndex]);

  const activeQuestion = filtered[currentIndex] || null;
  const activeProg = activeQuestion ? progressMap[activeQuestion.id] : undefined;
  const activeSelected = activeQuestion
    ? selectedAnswers[activeQuestion.id] ??
      (activeProg && activeProg.lastSelectedIndex >= 0 ? activeProg.lastSelectedIndex : undefined)
    : undefined;
  const activeHasAnswered = activeSelected !== undefined;

  // Live per-question timer (pauses once answered)
  useEffect(() => {
    if (viewMode !== 'focus' || !activeQuestion || activeHasAnswered) return;
    const id = window.setInterval(() => {
      setQuestionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [viewMode, activeQuestion, activeHasAnswered]);

  const recapCards = useMemo(
    () => getRecapCardsForContext(subject, searchTerm, 4),
    [subject, searchTerm],
  );

  const visibleTopicSets = useMemo(() => {
    if (subject === 'All') return TOPIC_REVISION_SETS.slice(0, 6);
    return TOPIC_REVISION_SETS.filter((s) => s.subject === subject);
  }, [subject]);

  const handleSelectOption = async (question: PyqQuestion, idx: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [question.id]: idx }));
    setTimeTakenMap((prev) => ({
      ...prev,
      [question.id]: prev[question.id] ?? Math.max(1, questionSeconds),
    }));
    setExpandedId(question.id);
    await onAttemptQuestion(question, idx);
  };

  const jumpToQuestion = (target: PyqQuestion) => {
    const idx = filtered.findIndex((item) => item.id === target.id);
    if (idx >= 0) {
      setCurrentIndex(idx);
      setQuestionSeconds(0);
    } else {
      setSubject(target.subject);
      setSearchTerm('');
      setRevisionMode('all');
      setDifficultyFilter('All');
      setViewMode('focus');
      setTimeout(() => {
        const nextIdx = combinedBank
          .filter((item) => item.subject === target.subject)
          .sort((a, b) => b.repeatFrequency - a.repeatFrequency || b.year - a.year)
          .findIndex((item) => item.id === target.id);
        setCurrentIndex(nextIdx >= 0 ? nextIdx : 0);
        setQuestionSeconds(0);
      }, 0);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPct =
    filtered.length > 0 ? Math.round(((currentIndex + 1) / filtered.length) * 100) : 0;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            OCEANOUS · Question Practice
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            High-Yield SSC CHSL Practice
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowRecap((v) => !v)}
            className="px-3.5 py-2 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#C6A769]" strokeWidth={1.35} />
            {showRecap ? 'Hide Formula Sheet' : 'Formula & Grammar Recap'}
          </button>
          <div className="flex items-center p-1 ocean-glass rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'focus' ? 'ocean-btn-gold-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              Focused Card
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                viewMode === 'list' ? 'ocean-btn-gold-active' : 'text-[var(--text-secondary)]'
              }`}
            >
              List ({filtered.length})
            </button>
          </div>
        </div>
      </div>

      {/* Pre-Practice Formula & Grammar Recap Sheet */}
      {showRecap && recapCards.length > 0 && (
        <section className="ocean-glass rounded-[22px] p-5 space-y-3">
          <div className="text-xs font-mono text-[var(--accent-gold-text)]">
            Pre-Practice Formula &amp; Grammar Recap · {subject}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {recapCards.map((card) => (
              <div
                key={card.id}
                className="p-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5"
              >
                <div className="text-xs font-semibold text-[var(--text-primary)]">
                  {card.title} · <span className="text-[var(--accent-gold-text)]">{card.topic}</span>
                </div>
                <pre className="text-xs font-mono whitespace-pre-wrap text-[var(--text-secondary)]">
                  {card.formula}
                </pre>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Compact Filters */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit">
            {SUBJECT_FILTERS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setSubject(tab.value);
                  setCurrentIndex(0);
                  setQuestionSeconds(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  subject === tab.value
                    ? 'ocean-btn-gold-active'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Core' },
                { id: 'most-important', label: 'Most Important' },
                { id: 'high-weightage', label: 'High-Weightage' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setRevisionMode(m.id);
                  setCurrentIndex(0);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  revisionMode === m.id
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent-gold)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentIndex(0);
              }}
              placeholder="Filter by topic, formula, or keyword..."
              className="w-full ocean-input rounded-lg pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value as 'All' | Difficulty);
              setCurrentIndex(0);
            }}
            aria-label="Filter by difficulty"
            className="sm:col-span-3 ocean-input rounded-lg px-3 py-2 text-xs"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Moderate">Medium</option>
            <option value="Tricky">Hard</option>
          </select>
          <div className="sm:col-span-3 flex items-center gap-2 overflow-x-auto">
            {visibleTopicSets.slice(0, 2).map((ts) => (
              <button
                key={ts.id}
                type="button"
                onClick={() => {
                  setSubject(ts.subject);
                  setSearchTerm(ts.searchKeyword);
                  setCurrentIndex(0);
                }}
                className="px-3 py-2 text-xs rounded-lg border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] whitespace-nowrap truncate"
              >
                {ts.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="ocean-glass rounded-[22px] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">No questions match your current filters.</p>
          <button
            type="button"
            onClick={() => {
              setSubject('All');
              setDifficultyFilter('All');
              setRevisionMode('all');
              setSearchTerm('');
            }}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'focus' && activeQuestion ? (
        /* ================= FOCUSED SINGLE QUESTION VIEW ================= */
        (() => {
          const q = activeQuestion;
          const meta = getQuestionMeta(q);
          const insight = getQuestionInsight(q);
          const similarThree = getThreeSimilarQuestions(q, combinedBank);
          const isExpanded = expandedId === q.id || activeHasAnswered;

          return (
            <div className="space-y-5">
              {/* Progress Bar & Live Timer */}
              <div className="ocean-glass rounded-[20px] px-5 py-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="font-mono text-[var(--text-secondary)] tabular-nums">
                    Question <span className="font-semibold text-[var(--text-primary)]">{currentIndex + 1}</span> of{' '}
                    {filtered.length} · Progress {progressPct}%
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-[var(--accent-gold-text)] inline-flex items-center gap-1.5 tabular-nums">
                      <Clock className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {formatTimer(questionSeconds)}
                      <span className="text-[var(--text-muted)]">
                        (Target {meta.timeRequiredSeconds}s)
                      </span>
                    </span>
                    <span className="font-mono text-[var(--text-secondary)]">
                      Difficulty: {meta.difficultyLabel}
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 ocean-progress-track">
                  <div
                    className="h-full ocean-progress-fill"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Large Readable Question Card */}
              <article className="ocean-glass-elevated rounded-[24px] p-6 sm:p-8 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[var(--accent-gold-text)]">
                      {q.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{meta.source} ({q.year})</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Repeated {q.repeatFrequency}×</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q)}
                      aria-label={activeProg?.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                      className={`px-3 py-1.5 text-xs rounded-lg border inline-flex items-center gap-1.5 transition-colors ${
                        activeProg?.bookmarked
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" strokeWidth={1.5} />
                      {activeProg?.bookmarked ? 'Bookmarked' : 'Bookmark'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAskAiTutor(q.question, q.subject)}
                      className="px-3 py-1.5 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#C6A769]" strokeWidth={1.35} />
                      Ask AI
                    </button>
                  </div>
                </div>

                <h2 className="text-xl sm:text-2xl font-medium leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                  {q.question}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {q.options.map((opt, idx) => {
                    const isSelected = activeSelected === idx;
                    const isCorrectOption = idx === q.correctIndex;
                    let cls =
                      'border-[var(--border-hairline)] hover:border-[var(--accent-gold)] bg-[var(--bg-surface)]';
                    if (activeHasAnswered) {
                      if (isCorrectOption) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                      else if (isSelected) cls = 'border-[#D64545] bg-[#D64545]/10';
                      else cls = 'border-[var(--border-hairline)] opacity-55';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(q, idx)}
                        className={`text-left px-4 py-3.5 rounded-xl border text-sm sm:text-base transition-colors flex items-center justify-between gap-3 ${cls}`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span className="font-mono text-xs text-[var(--text-secondary)] mt-1">
                            {String.fromCharCode(65 + idx)}.
                          </span>
                          <span>{opt}</span>
                        </div>
                        {activeHasAnswered && isCorrectOption && (
                          <span className="text-xs font-medium text-[#1E8E5A] inline-flex items-center gap-1 shrink-0">
                            <Check className="w-4 h-4" /> Correct
                          </span>
                        )}
                        {activeHasAnswered && isSelected && !isCorrectOption && (
                          <span className="text-xs font-medium text-[#D64545] inline-flex items-center gap-1 shrink-0">
                            <X className="w-4 h-4" /> Wrong
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Navigation Controls & Manual Explanation Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : q.id)}
                    className="text-xs font-medium text-[var(--accent-gold-text)] underline underline-offset-4"
                  >
                    {isExpanded ? 'Hide Explanation' : 'View Explanation & Shortcut'}
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={currentIndex === 0}
                      onClick={() => {
                        setCurrentIndex((i) => Math.max(0, i - 1));
                        setQuestionSeconds(0);
                      }}
                      className="px-3.5 py-2 text-xs rounded-lg ocean-btn-outline disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Previous
                    </button>
                    <button
                      type="button"
                      disabled={currentIndex >= filtered.length - 1}
                      onClick={() => {
                        setCurrentIndex((i) => Math.min(filtered.length - 1, i + 1));
                        setQuestionSeconds(0);
                      }}
                      className="px-4 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-40 inline-flex items-center gap-1.5"
                    >
                      Next Question <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>

              {/* ================= AFTER ANSWER BREAKDOWN ================= */}
              {isExpanded && (
                <section className="ocean-glass rounded-[24px] p-6 sm:p-7 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
                    <div>
                      <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                        Instant Result ·{' '}
                        {activeHasAnswered
                          ? activeSelected === q.correctIndex
                            ? 'Correct (+2.0 marks)'
                            : 'Incorrect (−0.5 marks)'
                          : 'Concept Preview'}{' '}
                        · Time Taken: {timeTakenMap[q.id] ?? questionSeconds}s (Target{' '}
                        {meta.timeRequiredSeconds}s)
                      </div>
                      <div className="text-base font-semibold text-[#1E8E5A] mt-1">
                        Correct Answer: {String.fromCharCode(65 + q.correctIndex)}.{' '}
                        {q.options[q.correctIndex]}
                      </div>
                    </div>
                    <span className="text-xs font-mono text-[var(--text-muted)]">
                      Formula / Rule: {q.formulaOrRule}
                    </span>
                  </div>

                  {/* Step-by-Step Explanation */}
                  <div className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Step-by-Step Explanation
                    </h3>
                    <ol className="space-y-1.5 text-sm text-[var(--text-secondary)] list-decimal pl-5 leading-relaxed">
                      {insight.steps.map((step, i) => (
                        <li key={i}>{step.replace(/^Step\s+\d+:\s*/i, '')}</li>
                      ))}
                    </ol>
                  </div>

                  {/* Shortcut Method, Common Mistake, Concept Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-hairline)] text-xs">
                    <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
                      <div className="font-semibold text-[var(--accent-gold-text)]">Shortcut Method</div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">{q.shortcut}</p>
                    </div>
                    <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
                      <div className="font-semibold text-[#D64545]">Common Mistake</div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">
                        {insight.commonMistake}
                      </p>
                    </div>
                    <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
                      <div className="font-semibold text-[#1E8E5A]">Concept Summary</div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">
                        {insight.conceptSummary}
                      </p>
                    </div>
                  </div>

                  {/* Suggest 3 Similar Practice Questions */}
                  <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      3 Similar Practice Questions
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {similarThree.map((sq) => (
                        <button
                          key={sq.id}
                          type="button"
                          onClick={() => jumpToQuestion(sq)}
                          className="text-left p-4 rounded-xl border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] bg-[var(--bg-surface)] transition-colors space-y-1.5"
                        >
                          <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                            {sq.topic} · {sq.year}
                          </div>
                          <div className="text-xs font-medium text-[var(--text-primary)] line-clamp-2">
                            {sq.question}
                          </div>
                          <div className="text-[11px] text-[var(--accent-gold-text)] underline underline-offset-4 pt-1">
                            Practice Question →
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              )}
            </div>
          );
        })()
      ) : (
        /* ================= LIST VIEW ================= */
        <div className="space-y-4">
          {filtered.map((q, listIdx) => {
            const meta = getQuestionMeta(q);
            const prog = progressMap[q.id];
            const selected =
              selectedAnswers[q.id] ??
              (prog && prog.lastSelectedIndex >= 0 ? prog.lastSelectedIndex : undefined);
            const hasAnswered = selected !== undefined;
            const isExpanded = expandedId === q.id || hasAnswered;
            const insight = getQuestionInsight(q);

            return (
              <article key={q.id} className="ocean-glass rounded-[22px] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-[var(--accent-gold-text)]">
                      #{listIdx + 1} · {q.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{meta.difficultyLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Repeated {q.repeatFrequency}×</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentIndex(listIdx);
                        setViewMode('focus');
                        setQuestionSeconds(0);
                      }}
                      className="px-3 py-1.5 text-xs rounded-lg ocean-btn-outline"
                    >
                      Open Focus Mode
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(q)}
                      aria-label="Bookmark"
                      className={`p-2 rounded-lg border transition-colors ${
                        prog?.bookmarked
                          ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <Bookmark className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>

                <h2 className="text-base sm:text-lg font-medium leading-relaxed">{q.question}</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {q.options.map((opt, idx) => {
                    const isSelected = selected === idx;
                    const isCorrectOption = idx === q.correctIndex;
                    let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                    if (hasAnswered) {
                      if (isCorrectOption) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                      else if (isSelected) cls = 'border-[#D64545] bg-[#D64545]/10';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(q, idx)}
                        className={`text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-2 ${cls}`}
                      >
                        <span>
                          {String.fromCharCode(65 + idx)}. {opt}
                        </span>
                        {hasAnswered && isCorrectOption && (
                          <Check className="w-4 h-4 text-[#1E8E5A]" />
                        )}
                        {hasAnswered && isSelected && !isCorrectOption && (
                          <X className="w-4 h-4 text-[#D64545]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {isExpanded && (
                  <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2 text-xs">
                    <div className="text-[#1E8E5A] font-semibold">
                      Correct Answer: {String.fromCharCode(65 + q.correctIndex)}.{' '}
                      {q.options[q.correctIndex]}
                    </div>
                    <p className="text-[var(--text-secondary)]">{q.explanation}</p>
                    <p className="text-[var(--accent-gold-text)] font-mono">
                      Shortcut: {q.shortcut}
                    </p>
                    <p className="text-[#D64545]">Common Mistake: {insight.commonMistake}</p>
                    <p className="text-[var(--text-primary)]">Concept: {insight.conceptSummary}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
