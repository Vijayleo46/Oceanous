import { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, X } from 'lucide-react';
import {
  getQuestionInsight,
  getQuestionMeta,
  isHighYieldPyq,
  PYQ_BANK,
  type PyqQuestion,
} from '../../data/questions';
import { FORMULA_CARDS, type FormulaCategory } from '../../data/studyContent';
import { SSC_CHSL_SYLLABUS } from '../../data/syllabus';
import type { QuestionProgressRecord, RevisionItemRecord, SubjectName } from '../../lib/firebase';

export type HubTab =
  | 'wrong'
  | 'bookmarked'
  | 'high-weightage'
  | 'quick-formulas'
  | 'quick-grammar'
  | 'reasoning-tricks'
  | 'gk-notes';

interface RevisionHubPageProps {
  progressMap: Record<string, QuestionProgressRecord>;
  revisionItems?: RevisionItemRecord[];
  initialTab?: HubTab;
  onAttemptQuestion: (question: PyqQuestion, selectedIndex: number) => Promise<void>;
  onToggleBookmark: (question: PyqQuestion) => Promise<void>;
  onToggleFavourite?: (question: PyqQuestion) => Promise<void>;
  onCreateRevisionItem?: (item: {
    kind: 'note' | 'checklist';
    title: string;
    content: string;
    completed: boolean;
    subject: string;
  }) => Promise<void>;
  onToggleRevisionItem?: (id: string, completed: boolean) => Promise<void>;
  onDeleteRevisionItem?: (id: string) => Promise<void>;
  onPracticeTopic?: (subject: SubjectName, topicKeyword: string) => void;
}

const REVISION_TABS: Array<{ id: HubTab; label: string }> = [
  { id: 'wrong', label: 'Wrong Questions' },
  { id: 'bookmarked', label: 'Bookmarked Questions' },
  { id: 'high-weightage', label: 'High-weightage Topics' },
  { id: 'quick-formulas', label: 'Quick Formula Revision' },
  { id: 'quick-grammar', label: 'Quick Grammar Revision' },
  { id: 'reasoning-tricks', label: 'Top Reasoning Tricks' },
  { id: 'gk-notes', label: 'Important GK Notes' },
];

const TAB_TO_FORMULA_CAT: Partial<Record<HubTab, FormulaCategory>> = {
  'quick-formulas': 'Maths Formulas',
  'quick-grammar': 'English Grammar Rules',
  'reasoning-tricks': 'Reasoning Shortcuts',
  'gk-notes': 'Static GK Notes',
};

export function RevisionHubPage({
  progressMap,
  initialTab = 'wrong',
  onAttemptQuestion,
  onToggleBookmark,
  onPracticeTopic,
}: RevisionHubPageProps) {
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const questions = useMemo(() => {
    if (tab === 'wrong') return PYQ_BANK.filter((q) => progressMap[q.id]?.lastWrong);
    if (tab === 'bookmarked') return PYQ_BANK.filter((q) => progressMap[q.id]?.bookmarked);
    if (tab === 'high-weightage') {
      return PYQ_BANK.filter((q) => isHighYieldPyq(q))
        .sort((a, b) => b.repeatFrequency - a.repeatFrequency)
        .slice(0, 20);
    }
    return [];
  }, [tab, progressMap]);

  const formulaDeck = useMemo(() => {
    const cat = TAB_TO_FORMULA_CAT[tab];
    if (!cat) return [];
    return FORMULA_CARDS.filter((c) => c.category === cat);
  }, [tab]);

  const highWeightSyllabus = useMemo(
    () =>
      SSC_CHSL_SYLLABUS.map((s) => ({
        subject: s.id,
        topics: s.topics.filter((t) => t.weightage === 'High'),
      })),
    [],
  );

  const isQuestionTab = tab === 'wrong' || tab === 'bookmarked' || tab === 'high-weightage';

  return (
    <div className="space-y-6 pb-10">
      <div className="pb-5 border-b border-[var(--border-hairline)]">
        <p className="text-xs font-mono text-[var(--accent-gold-text)]">
          OCEANOUS · Final Revision Mode
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
          Revision Mode
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Rapid revision across wrong questions, bookmarks, high-weightage topics, formulas, grammar rules, reasoning tricks, and GK notes.
        </p>
      </div>

      {/* Exact 7 Revision Mode Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit">
        {REVISION_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'ocean-btn-gold-active'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* High-Weightage Syllabus Map when on High-weightage Topics tab */}
      {tab === 'high-weightage' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {highWeightSyllabus.map((sec) => (
            <div key={sec.subject} className="ocean-glass rounded-[22px] p-5 space-y-3">
              <div className="text-xs font-mono font-semibold text-[var(--accent-gold-text)]">
                {sec.subject} · High-Weightage Areas
              </div>
              <div className="divide-y divide-[var(--border-hairline)]">
                {sec.topics.map((t) => (
                  <div key={t.topic} className="py-2 flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[var(--text-primary)]">{t.topic}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[var(--text-muted)]">{t.avgQuestionsInTier1}</span>
                      {onPracticeTopic && (
                        <button
                          type="button"
                          onClick={() => onPracticeTopic(sec.subject, t.topic.split('&')[0].trim())}
                          className="text-[var(--accent-gold-text)] underline underline-offset-4"
                        >
                          Practice
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Question Sets (Wrong Questions / Bookmarked Questions / High-Weightage PYQs) */}
      {isQuestionTab && (
        <>
          {questions.length === 0 ? (
            <div className="ocean-glass rounded-[22px] p-10 text-center space-y-2">
              <p className="text-sm font-medium">
                {tab === 'wrong'
                  ? 'No wrong questions queued'
                  : 'No bookmarked questions saved yet'}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Attempt or bookmark questions in Question Practice or Mock Tests to revise them here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {questions.map((q) => {
                const meta = getQuestionMeta(q);
                const prog = progressMap[q.id];
                const picked = answers[q.id];
                const answered = picked !== undefined;
                const insight = getQuestionInsight(q);

                return (
                  <article key={q.id} className="ocean-glass rounded-[22px] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                        {q.subject} · {q.topic} · {meta.difficultyLabel} · Repeated {q.repeatFrequency}×
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(q)}
                        aria-label="Toggle bookmark"
                        className={`p-2 rounded-lg border transition-colors ${
                          prog?.bookmarked
                            ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" strokeWidth={1.5} />
                      </button>
                    </div>

                    <h2 className="text-base sm:text-lg font-medium leading-relaxed">{q.question}</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, idx) => {
                        const isPicked = picked === idx;
                        const isRight = idx === q.correctIndex;
                        let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                        if (answered) {
                          if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                          else if (isPicked) cls = 'border-[#D64545] bg-[#D64545]/10';
                        }
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={async () => {
                              setAnswers((prev) => ({ ...prev, [q.id]: idx }));
                              await onAttemptQuestion(q, idx);
                            }}
                            className={`text-left px-4 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors flex items-center justify-between gap-2 ${cls}`}
                          >
                            <span>
                              {String.fromCharCode(65 + idx)}. {opt}
                            </span>
                            {answered && isRight && <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />}
                            {answered && isPicked && !isRight && (
                              <X className="w-3.5 h-3.5 text-[#D64545]" />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {answered && (
                      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2 text-xs">
                        <div className="text-[#1E8E5A] font-semibold">
                          Correct Answer: {String.fromCharCode(65 + q.correctIndex)}.{' '}
                          {q.options[q.correctIndex]}
                        </div>
                        <p className="text-[var(--text-secondary)] leading-relaxed">{q.explanation}</p>
                        <p className="text-[var(--accent-gold-text)] font-mono">
                          Shortcut: {q.shortcut}
                        </p>
                        <p className="text-[#D64545]">Common Mistake: {insight.commonMistake}</p>
                        <p className="text-[var(--text-primary)]">
                          Concept Summary: {insight.conceptSummary}
                        </p>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Quick Formula / Grammar / Reasoning Tricks / Important GK Notes */}
      {formulaDeck.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {formulaDeck.map((card) => (
            <article key={card.id} className="ocean-glass rounded-[22px] p-6 space-y-3">
              <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                {card.category} · {card.topic}
              </div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">{card.title}</h2>
              <pre className="p-3.5 rounded-xl ocean-input font-mono text-xs whitespace-pre-wrap leading-relaxed">
                {card.formula}
              </pre>
              <div className="text-xs text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-primary)]">Example: </span>
                {card.example}
              </div>
              <div className="text-xs text-[var(--accent-gold-text)]">{card.examNote}</div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
