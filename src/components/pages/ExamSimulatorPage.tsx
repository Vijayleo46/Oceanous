import { useEffect, useMemo, useState } from 'react';
import { Clock, Flag, CheckCircle2, AlertCircle } from 'lucide-react';
import { PYQ_BANK, predictRankBand, type PyqQuestion } from '../../data/questions';
import type { MockAttemptRecord, SubjectName } from '../../lib/firebase';

interface ExamSimulatorPageProps {
  onSaveSimulatorAttempt: (
    attempt: Omit<MockAttemptRecord, 'id' | 'userId' | 'createdAt'>,
    questionResults: Array<{ question: PyqQuestion; selectedIndex: number }>,
  ) => Promise<void>;
}

type PaletteStatus =
  | 'not-visited'
  | 'not-answered'
  | 'answered'
  | 'marked'
  | 'answered-marked';

const SECTION_ORDER: SubjectName[] = [
  'Reasoning',
  'General Awareness',
  'Quantitative Aptitude',
  'English',
];

export function ExamSimulatorPage({ onSaveSimulatorAttempt }: ExamSimulatorPageProps) {
  const simQuestions = useMemo(() => {
    const grouped: PyqQuestion[] = [];
    for (const sec of SECTION_ORDER) {
      const items = PYQ_BANK.filter((q) => q.subject === sec).slice(0, 10);
      grouped.push(...items);
    }
    return grouped;
  }, []);

  const [started, setStarted] = useState(false);
  const [showReviewScreen, setShowReviewScreen] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState(30 * 60);

  useEffect(() => {
    if (!started || submitted) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, submitted]);

  useEffect(() => {
    if (started && !submitted && secondsLeft === 0) {
      void finalizeExam();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, started, submitted]);

  const currentQuestion = simQuestions[currentIndex];

  const startExam = () => {
    setStarted(true);
    setSubmitted(false);
    setShowReviewScreen(false);
    setCurrentIndex(0);
    setResponses({});
    setMarked({});
    setVisited({ [simQuestions[0].id]: true });
    setSecondsLeft(30 * 60);
  };

  const goToIndex = (idx: number) => {
    setCurrentIndex(idx);
    const q = simQuestions[idx];
    if (q) {
      setVisited((prev) => ({ ...prev, [q.id]: true }));
    }
  };

  const getStatus = (qId: string): PaletteStatus => {
    const isAnswered = responses[qId] !== undefined;
    const isMarked = Boolean(marked[qId]);
    const isVisited = Boolean(visited[qId]);
    if (isAnswered && isMarked) return 'answered-marked';
    if (isMarked) return 'marked';
    if (isAnswered) return 'answered';
    if (isVisited) return 'not-answered';
    return 'not-visited';
  };

  const counts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let markedOnly = 0;
    let answeredMarked = 0;
    let notVisited = 0;
    for (const q of simQuestions) {
      const st = getStatus(q.id);
      if (st === 'answered') answered++;
      else if (st === 'not-answered') notAnswered++;
      else if (st === 'marked') markedOnly++;
      else if (st === 'answered-marked') answeredMarked++;
      else notVisited++;
    }
    return { answered, notAnswered, markedOnly, answeredMarked, notVisited };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simQuestions, responses, marked, visited]);

  const scorecard = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    let skipped = 0;
    const perSection = SECTION_ORDER.map((sec) => {
      const qs = simQuestions.filter((q) => q.subject === sec);
      let c = 0;
      let w = 0;
      let s = 0;
      for (const q of qs) {
        const ans = responses[q.id];
        if (ans === undefined) s++;
        else if (ans === q.correctIndex) c++;
        else w++;
      }
      correct += c;
      wrong += w;
      skipped += s;
      return {
        subject: sec,
        correct: c,
        wrong: w,
        skipped: s,
        score: Number((c * 2 - w * 0.5).toFixed(2)),
        maxScore: qs.length * 2,
      };
    });

    const totalScore = Number((correct * 2 - wrong * 0.5).toFixed(2));
    const maxScore = simQuestions.length * 2;
    const attempted = correct + wrong;
    const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
    const rankBand = predictRankBand(maxScore > 0 ? totalScore / maxScore : 0);
    return { correct, wrong, skipped, totalScore, maxScore, accuracy, rankBand, perSection };
  }, [simQuestions, responses]);

  const finalizeExam = async () => {
    if (submitted) return;
    setSubmitted(true);
    setShowReviewScreen(false);

    const timeSpentSeconds = 30 * 60 - secondsLeft;
    const results: Array<{ question: PyqQuestion; selectedIndex: number }> = [];
    for (const q of simQuestions) {
      if (responses[q.id] !== undefined) {
        results.push({ question: q, selectedIndex: responses[q.id] });
      }
    }

    await onSaveSimulatorAttempt(
      {
        testId: 'cbt_simulator_tier1',
        testTitle: 'OCEANOUS SSC CBT Simulator (40Q)',
        mode: 'simulator',
        score: scorecard.totalScore,
        maxScore: scorecard.maxScore,
        accuracy: scorecard.accuracy,
        correctCount: scorecard.correct,
        wrongCount: scorecard.wrong,
        unattemptedCount: scorecard.skipped,
        timeSpentSeconds,
        predictedRankBand: scorecard.rankBand,
      },
      results,
    );
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (!started) {
    return (
      <div className="max-w-3xl mx-auto ocean-glass rounded-[22px] p-8 space-y-6">
        <div className="space-y-2 border-b border-[var(--border-hairline)] pb-5">
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">
            Authentic SSC Computer-Based Test Interface
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold">
            SSC CHSL CBT Exam Simulator
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Real section switching, question palette status tracking, mark-for-review workflow, and +2.0 / −0.5 negative marking.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-3.5 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Questions</div>
            <div className="text-lg font-mono font-semibold mt-1">{simQuestions.length}</div>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Duration</div>
            <div className="text-lg font-mono font-semibold mt-1">30 min</div>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Correct</div>
            <div className="text-lg font-mono font-semibold text-[#1E8E5A] mt-1">+2.0</div>
          </div>
          <div className="p-3.5 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Negative</div>
            <div className="text-lg font-mono font-semibold text-[#D64545] mt-1">-0.5</div>
          </div>
        </div>

        <div className="space-y-2 text-xs text-[var(--text-secondary)] leading-relaxed">
          <div className="font-medium text-[var(--text-primary)]">Question Palette Legend</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded bg-[#1E8E5A] text-white font-mono text-[10px] flex items-center justify-center font-bold">1</span>
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded bg-[#D64545] text-white font-mono text-[10px] flex items-center justify-center font-bold">2</span>
              <span>Not Answered (Visited)</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded bg-[#C8A96A] text-white font-mono text-[10px] flex items-center justify-center font-bold">3</span>
              <span>Marked for Review</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded bg-[#1E8E5A] text-white font-mono text-[10px] flex items-center justify-center font-bold ring-2 ring-[#C8A96A]">4</span>
              <span>Answered & Marked (Evaluated)</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={startExam}
          className="px-6 py-2.5 text-sm rounded-lg ocean-btn-gold"
        >
          Begin CBT Simulation
        </button>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-xs font-mono text-[var(--accent-gold-text)]">Official CBT Score Card</p>
            <h1 className="text-2xl font-semibold mt-1">Exam Simulation Complete</h1>
          </div>
          <button
            type="button"
            onClick={startExam}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
          >
            Restart CBT Session
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Final Score</div>
            <div className="text-3xl font-mono font-semibold text-[var(--accent-gold-text)] mt-2 tabular-nums">
              {scorecard.totalScore} / {scorecard.maxScore}
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Accuracy</div>
            <div className="text-3xl font-mono font-semibold text-[#1E8E5A] mt-2 tabular-nums">
              {scorecard.accuracy}%
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Attempt Summary</div>
            <div className="text-xs font-mono mt-3 tabular-nums">
              {scorecard.correct} Correct · {scorecard.wrong} Wrong · {scorecard.skipped} Skipped
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Projected Standing</div>
            <div className="text-sm font-semibold mt-3">{scorecard.rankBand}</div>
          </div>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 space-y-4">
          <h2 className="text-base font-semibold">Section-Wise Score Card</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Section</th>
                  <th className="py-2 px-3 font-medium text-right">Correct</th>
                  <th className="py-2 px-3 font-medium text-right">Wrong</th>
                  <th className="py-2 px-3 font-medium text-right">Skipped</th>
                  <th className="py-2 pl-3 font-medium text-right">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {scorecard.perSection.map((row) => (
                  <tr key={row.subject}>
                    <td className="py-2.5 pr-4 font-medium">{row.subject}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1E8E5A]">
                      {row.correct}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#D64545]">
                      {row.wrong}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {row.skipped}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-[var(--accent-gold-text)]">
                      {row.score} / {row.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  if (showReviewScreen) {
    return (
      <div className="max-w-2xl mx-auto ocean-glass rounded-[22px] p-8 space-y-6">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--accent-gold-text)] shrink-0 mt-0.5" />
          <div>
            <h2 className="text-xl font-semibold">Review Before Final Submission</h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Verify your attempt summary across all 4 sections before locking your CBT scorecard.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Answered</div>
            <div className="text-xl font-mono font-semibold text-[#1E8E5A] mt-1">
              {counts.answered + counts.answeredMarked}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Not Answered</div>
            <div className="text-xl font-mono font-semibold text-[#D64545] mt-1">
              {counts.notAnswered}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Marked Only</div>
            <div className="text-xl font-mono font-semibold text-[var(--accent-gold-text)] mt-1">
              {counts.markedOnly}
            </div>
          </div>
          <div className="p-3 rounded-lg border border-[var(--border-hairline)]">
            <div className="text-[var(--text-secondary)]">Not Visited</div>
            <div className="text-xl font-mono font-semibold mt-1">{counts.notVisited}</div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => setShowReviewScreen(false)}
            className="px-4 py-2 text-xs font-medium rounded-lg ocean-btn-outline"
          >
            Return to Questions
          </button>
          <button
            type="button"
            onClick={finalizeExam}
            className="px-5 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" />
            Confirm Final Submission
          </button>
        </div>
      </div>
    );
  }

  const selected = responses[currentQuestion.id];

  return (
    <div className="space-y-4">
      <div className="ocean-glass rounded-[22px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {SECTION_ORDER.map((sec) => {
            const firstIdx = simQuestions.findIndex((q) => q.subject === sec);
            const activeSec = currentQuestion.subject === sec;
            return (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  if (firstIdx >= 0) goToIndex(firstIdx);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  activeSec
                    ? 'ocean-btn-gold-active'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {sec}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 font-mono text-sm text-[var(--accent-gold-text)] tabular-nums">
            <Clock className="w-4 h-4" />
            {formatTimer(secondsLeft)}
          </div>
          <button
            type="button"
            onClick={() => setShowReviewScreen(true)}
            className="px-3.5 py-1.5 text-xs rounded-lg ocean-btn-gold whitespace-nowrap"
          >
            Review & Submit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 ocean-glass rounded-[22px] p-6 space-y-6">
          <div className="flex items-center justify-between text-xs border-b border-[var(--border-hairline)] pb-3">
            <span className="font-mono font-semibold">
              Question No. {currentIndex + 1} / {simQuestions.length}
            </span>
            <span className="text-[var(--text-secondary)]">
              {currentQuestion.subject} · +2.0 / -0.5
            </span>
          </div>

          <h2 className="text-base sm:text-lg font-medium leading-relaxed min-h-[3.5rem]">
            {currentQuestion.question}
          </h2>

          <div className="space-y-2.5">
            {currentQuestion.options.map((opt, idx) => {
              const isSelected = selected === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    setResponses((prev) => ({ ...prev, [currentQuestion.id]: idx }))
                  }
                  className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-start gap-3 ${
                    isSelected
                      ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-white font-medium'
                      : 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  <span className="font-mono text-xs mt-0.5">
                    ({String.fromCharCode(65 + idx)})
                  </span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMarked((prev) => ({ ...prev, [currentQuestion.id]: true }));
                  if (currentIndex < simQuestions.length - 1) goToIndex(currentIndex + 1);
                }}
                className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--accent-gold)] text-[var(--accent-gold-text)] hover:bg-[var(--accent-gold-soft)] transition-colors inline-flex items-center gap-1.5"
              >
                <Flag className="w-3.5 h-3.5" />
                Mark for Review & Next
              </button>
              <button
                type="button"
                onClick={() => {
                  setResponses((prev) => {
                    const next = { ...prev };
                    delete next[currentQuestion.id];
                    return next;
                  });
                  setMarked((prev) => ({ ...prev, [currentQuestion.id]: false }));
                }}
                className="px-3.5 py-2 text-xs font-medium rounded-lg ocean-btn-outline"
              >
                Clear Response
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setMarked((prev) => ({ ...prev, [currentQuestion.id]: false }));
                if (currentIndex < simQuestions.length - 1) {
                  goToIndex(currentIndex + 1);
                } else {
                  setShowReviewScreen(true);
                }
              }}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
            >
              {currentIndex < simQuestions.length - 1 ? 'Save & Next' : 'Save & Review'}
            </button>
          </div>
        </div>

        <aside className="lg:col-span-4 ocean-glass rounded-[22px] p-5 space-y-5">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold">Question Palette</h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Answered: {counts.answered + counts.answeredMarked} · Marked: {counts.markedOnly} · Left:{' '}
              {counts.notVisited + counts.notAnswered}
            </p>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {simQuestions.map((q, idx) => {
              const st = getStatus(q.id);
              const isCurrent = idx === currentIndex;
              let paletteStyle = 'border-[var(--border-hairline)] text-[var(--text-secondary)]';
              if (st === 'answered') {
                paletteStyle = 'bg-[#1E8E5A] text-white border-[#1E8E5A] font-semibold';
              } else if (st === 'not-answered') {
                paletteStyle = 'bg-[#D64545] text-white border-[#D64545] font-semibold';
              } else if (st === 'marked') {
                paletteStyle = 'bg-[#C8A96A] text-white border-[#C8A96A] font-semibold';
              } else if (st === 'answered-marked') {
                paletteStyle = 'bg-[#1E8E5A] text-white border-[#C8A96A] ring-2 ring-[#C8A96A] font-semibold';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => goToIndex(idx)}
                  className={`h-9 rounded-md border text-xs font-mono tabular-nums transition-transform ${paletteStyle} ${
                    isCurrent ? 'ring-2 ring-[var(--text-primary)] scale-105' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2 text-[11px] text-[var(--text-secondary)]">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-[#1E8E5A] inline-block" />
              <span>Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-[#D64545] inline-block" />
              <span>Not Answered</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded bg-[#C8A96A] inline-block" />
              <span>Marked</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded border border-[var(--border-strong)] inline-block" />
              <span>Not Visited</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
