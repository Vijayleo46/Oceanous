import { useMemo, useState } from 'react';
import { Search, Check, X } from 'lucide-react';
import {
  CURRENT_AFFAIRS,
  DAILY_CA_QUIZ,
  type CurrentAffairsCategory,
} from '../../data/studyContent';

type CaTab = 'All' | 'Daily Quiz' | CurrentAffairsCategory;

const CA_CATEGORIES: CaTab[] = [
  'All',
  'Daily Quiz',
  'Monthly Capsules',
  'One-Liners',
  'Government Schemes',
  'Science',
  'Sports',
  'Awards',
  'Economy',
  'International News',
];

import type { CurrentAffairsItem } from '../../data/studyContent';

export function CurrentAffairsPage({ extraItems = [] }: { extraItems?: CurrentAffairsItem[] }) {
  const [category, setCategory] = useState<CaTab>('All');
  const [search, setSearch] = useState('');
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const combinedAffairs = useMemo(() => [...extraItems, ...CURRENT_AFFAIRS], [extraItems]);

  const filtered = useMemo(() => {
    if (category === 'Daily Quiz') return [];
    const term = search.trim().toLowerCase();
    return combinedAffairs.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (
        term &&
        !item.title.toLowerCase().includes(term) &&
        !item.summary.toLowerCase().includes(term) &&
        !item.examAngle.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [combinedAffairs, category, search]);

  const quizScore = useMemo(() => {
    let correct = 0;
    let attempted = 0;
    for (const q of DAILY_CA_QUIZ) {
      if (quizAnswers[q.id] !== undefined) {
        attempted++;
        if (quizAnswers[q.id] === q.correctIndex) correct++;
      }
    }
    return { correct, attempted, total: DAILY_CA_QUIZ.length };
  }, [quizAnswers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · General Awareness</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            Current Affairs & Daily Quiz
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Monthly capsules, daily quiz, government schemes, science, sports, awards, economy, and international developments.
          </p>
        </div>

        {category !== 'Daily Quiz' && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search schemes, awards, summits..."
              className="w-full ocean-input rounded-lg pl-9 pr-3 py-2 text-xs"
            />
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg">
        {CA_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'ocean-btn-gold-active'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {category === 'Daily Quiz' ? (
        <div className="space-y-5">
          <div className="ocean-glass rounded-[22px] p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Today&apos;s Rapid Current Affairs Quiz</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Score: <span className="font-mono text-[var(--accent-gold-text)]">{quizScore.correct}/{quizScore.total}</span> ({quizScore.attempted} answered)
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuizAnswers({})}
              className="px-3.5 py-1.5 text-xs rounded-lg ocean-btn-outline"
            >
              Reset Quiz
            </button>
          </div>

          <div className="space-y-4">
            {DAILY_CA_QUIZ.map((q, idx) => {
              const chosen = quizAnswers[q.id];
              const answered = chosen !== undefined;
              return (
                <article key={q.id} className="ocean-glass rounded-[22px] p-6 space-y-4">
                  <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                    Q{idx + 1} · {q.topic}
                  </div>
                  <h3 className="text-base font-medium leading-relaxed">{q.prompt}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isRight = oIdx === q.correctIndex;
                      let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                      if (answered) {
                        if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                        else if (isChosen) cls = 'border-[#D64545] bg-[#D64545]/10';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                          className={`text-left px-4 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                        >
                          <span>
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </span>
                          {answered && isRight && <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />}
                          {answered && isChosen && !isRight && <X className="w-3.5 h-3.5 text-[#D64545]" />}
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <p className="text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-hairline)]">
                      {q.explanation}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <article key={item.id} className="ocean-glass rounded-[22px] p-6 space-y-3">
              <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                {item.category} · {item.month}
              </div>
              <h2 className="text-lg font-semibold">{item.title}</h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.summary}</p>
              <div className="pt-3 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                <span className="font-medium text-[var(--text-primary)]">Exam Angle: </span>
                {item.examAngle}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
