import { useState } from 'react';
import { REPEATED_TRENDS, PYQ_BANK, type PyqQuestion } from '../../data/questions';
import type { SubjectName } from '../../lib/firebase';
import { ArrowRight, BookOpen } from 'lucide-react';

interface RepeatedTrendsPageProps {
  onOpenPyqBySubject: () => void;
  onPracticeTopicSet: (subject: SubjectName, conceptKeyword: string) => void;
  onAskAiTutor: (question: string, subject: string) => void;
}

const CONCEPT_KEYWORD_MAP: Record<string, string> = {
  trend_1: 'Dances',
  trend_2: 'Algebra',
  trend_3: 'Analogy',
  trend_4: 'Error',
  trend_5: 'Tangent',
  trend_6: 'Constitution',
};

export function RepeatedTrendsPage({
  onOpenPyqBySubject,
  onPracticeTopicSet,
  onAskAiTutor,
}: RepeatedTrendsPageProps) {
  const [subjectFilter, setSubjectFilter] = useState<'All' | SubjectName>('All');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const visibleTrends = REPEATED_TRENDS.filter(
    (t) => subjectFilter === 'All' || t.subject === subjectFilter,
  );

  const maxFreq = Math.max(...REPEATED_TRENDS.map((t) => t.frequency2018to2025));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            2018–2025 High-Weightage Analysis
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            Most Important Concepts &amp; Recurring Patterns
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-2xl">
            Focus your revision hours on the exact concepts, formulas, and grammar rules that recur most frequently across official SSC CHSL shifts.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPyqBySubject}
          className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          Open Topic Revision Sets
          <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit">
        {(['All', 'Quantitative Aptitude', 'Reasoning', 'English', 'General Awareness'] as const).map(
          (tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setSubjectFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subjectFilter === tab
                  ? 'ocean-btn-gold-active'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab}
            </button>
          ),
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {visibleTrends.map((trend) => {
          const pct = Math.round((trend.frequency2018to2025 / maxFreq) * 100);
          const samples = trend.sampleQuestionIds
            .map((id) => PYQ_BANK.find((q) => q.id === id))
            .filter(Boolean) as PyqQuestion[];
          const keyword = CONCEPT_KEYWORD_MAP[trend.id] || trend.concept.split(' ')[0];

          return (
            <article key={trend.id} className="ocean-glass rounded-[22px] p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                    {trend.subject} · {trend.probability} Weightage
                  </div>
                  <h2 className="text-lg font-semibold">{trend.concept}</h2>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xl font-mono font-semibold text-[var(--accent-gold-text)] tabular-nums">
                    {trend.frequency2018to2025}×
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">shifts</div>
                </div>
              </div>

              <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
                <div className="h-full bg-[var(--accent-gold)]" style={{ width: `${pct}%` }} />
              </div>

              <div className="space-y-2 text-xs">
                <div className="text-[var(--text-muted)] font-medium">Pre-Practice Formula / Rule Recap</div>
                <p className="font-mono leading-relaxed">{trend.importantFormula}</p>
              </div>

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{trend.examTip}</p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onPracticeTopicSet(trend.subject, keyword)}
                  className="px-3.5 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Recap &amp; Practice Topic Set
                </button>
                <span className="text-[11px] font-mono text-[var(--text-muted)]">
                  {samples.length} high-yield PYQ examples below
                </span>
              </div>

              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                <div className="text-xs font-medium">Commonly Tested Variations</div>
                {samples.map((q) => {
                  const revealed = revealedIds[q.id];
                  return (
                    <div
                      key={q.id}
                      className="pt-2 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-2"
                    >
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        <span className="font-mono text-[var(--text-muted)] mr-1.5">{q.year} ·</span>
                        {q.question}
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                          }
                          className="text-xs text-[var(--accent-gold-text)] underline underline-offset-4"
                        >
                          {revealed ? 'Hide Answer' : 'Reveal Answer & Shortcut'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAskAiTutor(q.question, q.subject)}
                          className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4"
                        >
                          Ask AI Tutor
                        </button>
                      </div>
                      {revealed && (
                        <div className="text-xs space-y-1 pt-1">
                          <div>
                            <span className="text-[#1E8E5A] font-medium">Answer: </span>
                            {q.options[q.correctIndex]}
                          </div>
                          <div className="text-[var(--text-secondary)]">{q.shortcut}</div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
