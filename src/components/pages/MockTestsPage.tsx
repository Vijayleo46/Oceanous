import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Clock, Flag, RotateCcw, Sparkles, X, Zap } from 'lucide-react';
import {
  buildDailyQuickRevisionTest,
  MOCK_TESTS,
  PYQ_BANK,
  predictRankBand,
  type MockTestConfig,
  type PyqQuestion,
} from '../../data/questions';
import { getRecapCardsForContext } from '../../data/studyContent';
import type { MockAttemptRecord, QuestionProgressRecord, SubjectName } from '../../lib/firebase';

export interface MockTestSeed {
  testId: string;
  nonce: number;
}

interface MockTestsPageProps {
  mockAttempts: MockAttemptRecord[];
  progressMap?: Record<string, QuestionProgressRecord>;
  initialTestSeed?: MockTestSeed | null;
  onSaveMockAttempt: (
    attempt: Omit<MockAttemptRecord, 'id' | 'userId' | 'createdAt'>,
    questionResults: Array<{ question: PyqQuestion; selectedIndex: number }>,
  ) => Promise<void>;
}

interface AiMockAnalysis {
  summary: string;
  strengths: string[];
  priorityFixes: string[];
  timeStrategy: string;
  nextDrillPlan: string[];
}

type PaletteStatus = 'not-visited' | 'not-answered' | 'answered' | 'marked' | 'answered-marked';

export function MockTestsPage({
  mockAttempts,
  progressMap = {},
  initialTestSeed,
  onSaveMockAttempt,
}: MockTestsPageProps) {
  const [activeTest, setActiveTest] = useState<MockTestConfig | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [marked, setMarked] = useState<Record<string, boolean>>({});
  const [visited, setVisited] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [showDailyRecap, setShowDailyRecap] = useState(false);
  const [openRecapIds, setOpenRecapIds] = useState<Record<string, boolean>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    test: MockTestConfig;
    score: number;
    maxScore: number;
    accuracy: number;
    correctCount: number;
    wrongCount: number;
    unattemptedCount: number;
    negativeMarksLost: number;
    avgSecPerQuestion: number;
    timeSpentSeconds: number;
    predictedRankBand: string;
    sectionBreakdown: Record<string, { correct: number; wrong: number; unattempted: number; timeSec: number }>;
    topicScores: Array<{
      topic: string;
      subject: string;
      correct: number;
      wrong: number;
      unattempted: number;
      accuracy: number;
      netScore: number;
      timeSec: number;
    }>;
    fastestQSec: number;
    slowestQSec: number;
    weakTopics: string[];
    strongTopics: string[];
  } | null>(null);
  const [questionTimeMap, setQuestionTimeMap] = useState<Record<string, number>>({});

  const [aiAnalysis, setAiAnalysis] = useState<AiMockAnalysis | null>(null);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const dailyQuickTest = useMemo(() => buildDailyQuickRevisionTest(progressMap), [progressMap]);

  const dailyRecapCards = useMemo(
    () => getRecapCardsForContext('All', dailyQuickTest.focusTopics.join(' '), 4),
    [dailyQuickTest.focusTopics],
  );

  const startTest = (test: MockTestConfig) => {
    setActiveTest(test);
    setAnswers({});
    setMarked({});
    setVisited(test.questionIds[0] ? { [test.questionIds[0]]: true } : {});
    setQuestionTimeMap({});
    setCurrentIdx(0);
    setSecondsLeft(test.durationMinutes * 60);
    setSubmittedResult(null);
    setAiAnalysis(null);
    setAiError(null);
  };

  useEffect(() => {
    if (!initialTestSeed?.testId) return;
    const match = MOCK_TESTS.find((m) => m.id === initialTestSeed.testId);
    if (match) {
      startTest(match);
    }
  }, [initialTestSeed]);

  const testQuestions = useMemo(() => {
    if (!activeTest) return [];
    return activeTest.questionIds
      .map((id) => PYQ_BANK.find((q) => q.id === id))
      .filter(Boolean) as PyqQuestion[];
  }, [activeTest]);

  const testSections = useMemo(() => {
    const seen: SubjectName[] = [];
    for (const q of testQuestions) {
      if (!seen.includes(q.subject)) seen.push(q.subject);
    }
    return seen;
  }, [testQuestions]);

  useEffect(() => {
    if (!activeTest || submittedResult) return;
    const activeQId = testQuestions[currentIdx]?.id;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
      if (activeQId) {
        setQuestionTimeMap((prev) => ({
          ...prev,
          [activeQId]: (prev[activeQId] || 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTest, submittedResult, testQuestions, currentIdx]);

  useEffect(() => {
    if (activeTest && !submittedResult && secondsLeft === 0) {
      void handleSubmitTest();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft, activeTest, submittedResult]);

  const goToIndex = (idx: number) => {
    setCurrentIdx(idx);
    const q = testQuestions[idx];
    if (q) setVisited((prev) => ({ ...prev, [q.id]: true }));
  };

  const getPaletteStatus = (qId: string): PaletteStatus => {
    const isAnswered = answers[qId] !== undefined;
    const isMarked = Boolean(marked[qId]);
    const isVisited = Boolean(visited[qId]);
    if (isAnswered && isMarked) return 'answered-marked';
    if (isMarked) return 'marked';
    if (isAnswered) return 'answered';
    if (isVisited) return 'not-answered';
    return 'not-visited';
  };

  const handleSubmitTest = async () => {
    if (!activeTest || submittedResult) return;
    const totalSeconds = activeTest.durationMinutes * 60;
    const timeSpentSeconds = Math.max(1, totalSeconds - secondsLeft);

    let correctCount = 0;
    let wrongCount = 0;
    let unattemptedCount = 0;
    const sectionBreakdown: Record<string, { correct: number; wrong: number; unattempted: number; timeSec: number }> = {};
    const topicPerf: Record<
      string,
      {
        topic: string;
        subject: string;
        label: string;
        correct: number;
        wrong: number;
        unattempted: number;
        totalAttempted: number;
        timeSec: number;
      }
    > = {};
    const questionResults: Array<{ question: PyqQuestion; selectedIndex: number }> = [];
    const attemptedTimes: number[] = [];

    for (const q of testQuestions) {
      if (!sectionBreakdown[q.subject]) {
        sectionBreakdown[q.subject] = { correct: 0, wrong: 0, unattempted: 0, timeSec: 0 };
      }
      const qTime = questionTimeMap[q.id] || 0;
      sectionBreakdown[q.subject].timeSec += qTime;

      const tKey = `${q.subject}::${q.topic}`;
      if (!topicPerf[tKey]) {
        topicPerf[tKey] = {
          topic: q.topic,
          subject: q.subject,
          label: `${q.subject}: ${q.topic}`,
          correct: 0,
          wrong: 0,
          unattempted: 0,
          totalAttempted: 0,
          timeSec: 0,
        };
      }
      topicPerf[tKey].timeSec += qTime;

      const selected = answers[q.id];
      if (selected === undefined) {
        unattemptedCount++;
        sectionBreakdown[q.subject].unattempted++;
        topicPerf[tKey].unattempted++;
      } else {
        attemptedTimes.push(Math.max(1, qTime));
        questionResults.push({ question: q, selectedIndex: selected });
        topicPerf[tKey].totalAttempted++;
        if (selected === q.correctIndex) {
          correctCount++;
          sectionBreakdown[q.subject].correct++;
          topicPerf[tKey].correct++;
        } else {
          wrongCount++;
          sectionBreakdown[q.subject].wrong++;
          topicPerf[tKey].wrong++;
        }
      }
    }

    const negativeMarksLost = Number((wrongCount * 0.5).toFixed(2));
    const score = Number((correctCount * 2 - negativeMarksLost).toFixed(2));
    const maxScore = testQuestions.length * 2;
    const attempted = correctCount + wrongCount;
    const accuracy = attempted > 0 ? Number(((correctCount / attempted) * 100).toFixed(1)) : 0;
    const avgSecPerQuestion = attempted > 0 ? Math.round(timeSpentSeconds / attempted) : 0;
    const rankBand = predictRankBand(maxScore > 0 ? score / maxScore : 0);

    const fastestQSec = attemptedTimes.length > 0 ? Math.min(...attemptedTimes) : 0;
    const slowestQSec = attemptedTimes.length > 0 ? Math.max(...attemptedTimes) : 0;

    const topicScores = Object.values(topicPerf)
      .map((t) => ({
        topic: t.topic,
        subject: t.subject,
        correct: t.correct,
        wrong: t.wrong,
        unattempted: t.unattempted,
        accuracy: t.totalAttempted > 0 ? Math.round((t.correct / t.totalAttempted) * 100) : 0,
        netScore: Number((t.correct * 2 - t.wrong * 0.5).toFixed(2)),
        timeSec: t.timeSec,
      }))
      .sort((a, b) => a.accuracy - b.accuracy || b.wrong - a.wrong);

    const weakTopics = Object.values(topicPerf)
      .filter((t) => t.totalAttempted > 0 && t.correct / t.totalAttempted < 0.7)
      .map((t) => t.label);
    const strongTopics = Object.values(topicPerf)
      .filter((t) => t.totalAttempted > 0 && t.correct / t.totalAttempted >= 0.8)
      .map((t) => t.label);

    const resultPayload = {
      test: activeTest,
      score,
      maxScore,
      accuracy,
      correctCount,
      wrongCount,
      unattemptedCount,
      negativeMarksLost,
      avgSecPerQuestion,
      timeSpentSeconds,
      predictedRankBand: rankBand,
      sectionBreakdown,
      topicScores,
      fastestQSec,
      slowestQSec,
      weakTopics,
      strongTopics,
    };

    setSubmittedResult(resultPayload);

    await onSaveMockAttempt(
      {
        testId: activeTest.id,
        testTitle: activeTest.title,
        mode: activeTest.mode,
        score,
        maxScore,
        accuracy,
        correctCount,
        wrongCount,
        unattemptedCount,
        timeSpentSeconds,
        predictedRankBand: rankBand,
      },
      questionResults,
    );
  };

  const handleRunAiAnalysis = async () => {
    if (!submittedResult) return;
    setAnalyzingAi(true);
    setAiError(null);
    try {
      const resp = await fetch('/api/ai/mock-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          testTitle: submittedResult.test.title,
          mode: submittedResult.test.mode,
          score: submittedResult.score,
          maxScore: submittedResult.maxScore,
          accuracy: submittedResult.accuracy,
          timeSpentSeconds: submittedResult.timeSpentSeconds,
          sectionBreakdown: submittedResult.sectionBreakdown,
          weakTopics: submittedResult.weakTopics,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'AI performance analysis failed.');
      setAiAnalysis(data as AiMockAnalysis);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Performance Analyzer.');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ================= SUBMITTED RESULT & AUTO ANALYSIS =================
  if (submittedResult) {
    return (
      <div className="space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-xs font-mono text-[var(--accent-gold-text)]">
              Auto Analysis &amp; SSC Score Card
            </p>
            <h1 className="text-2xl font-semibold mt-1">{submittedResult.test.title}</h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => startTest(submittedResult.test)}
              className="px-4 py-2 text-xs font-medium rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Retake Test
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTest(null);
                setSubmittedResult(null);
              }}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
            >
              All Mock Tests
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Net Score (+2 / −0.5)</div>
            <div className="text-3xl font-mono font-semibold mt-2 tabular-nums text-[var(--accent-gold-text)]">
              {submittedResult.score} / {submittedResult.maxScore}
            </div>
            <div className="text-xs text-[#D64545] mt-1 font-mono">
              −{submittedResult.negativeMarksLost} negative penalty
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Accuracy &amp; Speed</div>
            <div className="text-3xl font-mono font-semibold mt-2 tabular-nums text-[#1E8E5A]">
              {submittedResult.accuracy}%
            </div>
            <div className="text-xs text-[var(--text-muted)] mt-1 font-mono">
              {submittedResult.avgSecPerQuestion}s / attempted Q
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Attempt Breakdown</div>
            <div className="text-sm font-mono mt-3 tabular-nums">
              {submittedResult.correctCount} Correct · {submittedResult.wrongCount} Wrong ·{' '}
              {submittedResult.unattemptedCount} Skipped
            </div>
          </div>
          <div className="ocean-glass rounded-[22px] p-5">
            <div className="text-xs text-[var(--text-secondary)]">Standing Estimate</div>
            <div className="text-sm font-semibold mt-3">{submittedResult.predictedRankBand}</div>
          </div>
        </div>

        {/* Instant Auto Analysis */}
        <div className="ocean-glass rounded-[22px] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="text-lg font-semibold">Instant Auto Analysis</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Sectional performance, negative marking impact, and priority revision topics.
              </p>
            </div>
            <button
              type="button"
              disabled={analyzingAi}
              onClick={handleRunAiAnalysis}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {analyzingAi ? 'Running Deep AI Coach...' : 'Deep AI Coach Analysis'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Section</th>
                  <th className="py-2 px-3 font-medium text-right">Correct</th>
                  <th className="py-2 px-3 font-medium text-right">Wrong</th>
                  <th className="py-2 px-3 font-medium text-right">Skipped</th>
                  <th className="py-2 pl-3 font-medium text-right">Net Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {Object.entries(submittedResult.sectionBreakdown).map(([sec, row]) => (
                  <tr key={sec}>
                    <td className="py-2.5 pr-4 font-medium">{sec}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1E8E5A]">
                      {row.correct}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#D64545]">
                      {row.wrong}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-muted)]">
                      {row.unattempted}
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[var(--accent-gold-text)] font-semibold">
                      {(row.correct * 2 - row.wrong * 0.5).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Speed Report & Accuracy Report */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--accent-gold-text)]">Speed Report</span>
                <span className="font-mono text-[var(--text-muted)]">Target &le; 36s / Q</span>
              </div>
              <div className="grid grid-cols-3 gap-2 font-mono tabular-nums pt-1">
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Avg Speed</div>
                  <div className="text-sm font-semibold">{submittedResult.avgSecPerQuestion}s/Q</div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Fastest Q</div>
                  <div className="text-sm font-semibold text-[#1E8E5A]">
                    {submittedResult.fastestQSec}s
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[var(--text-muted)]">Slowest Q</div>
                  <div className="text-sm font-semibold text-[#D64545]">
                    {submittedResult.slowestQSec}s
                  </div>
                </div>
              </div>
              <div className="space-y-1 pt-2 border-t border-[var(--border-hairline)]">
                {Object.entries(submittedResult.sectionBreakdown).map(([sec, row]) => {
                  const secAtt = row.correct + row.wrong;
                  const secPace = secAtt > 0 ? Math.round(row.timeSec / secAtt) : 0;
                  return (
                    <div key={sec} className="flex items-center justify-between">
                      <span className="text-[var(--text-secondary)]">{sec}</span>
                      <span className="font-mono tabular-nums">
                        {formatTime(row.timeSec)} ({secPace}s/Q)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#1E8E5A]">Accuracy Report</span>
                <span className="font-mono text-[var(--text-muted)]">
                  Attempt Rate{' '}
                  {Math.round(
                    ((submittedResult.correctCount + submittedResult.wrongCount) /
                      Math.max(
                        1,
                        submittedResult.correctCount +
                          submittedResult.wrongCount +
                          submittedResult.unattemptedCount,
                      )) *
                      100,
                  )}
                  %
                </span>
              </div>
              <div className="space-y-2 pt-1">
                {Object.entries(submittedResult.sectionBreakdown).map(([sec, row]) => {
                  const secAtt = row.correct + row.wrong;
                  const secAcc = secAtt > 0 ? Math.round((row.correct / secAtt) * 100) : 0;
                  return (
                    <div key={sec} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[var(--text-secondary)]">{sec}</span>
                        <span className="font-mono tabular-nums">{secAcc}%</span>
                      </div>
                      <div className="w-full h-1.5 ocean-progress-track">
                        <div
                          className="h-full ocean-progress-fill"
                          style={{ width: `${secAcc}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Topic-wise Score Table */}
          {submittedResult.topicScores.length > 0 && (
            <div className="pt-2 space-y-2">
              <h3 className="text-sm font-semibold">Topic-wise Score Breakdown</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                      <th className="py-2 pr-3 font-medium">Topic</th>
                      <th className="py-2 px-3 font-medium">Subject</th>
                      <th className="py-2 px-2 font-medium text-right">Right</th>
                      <th className="py-2 px-2 font-medium text-right">Wrong</th>
                      <th className="py-2 px-2 font-medium text-right">Accuracy</th>
                      <th className="py-2 pl-2 font-medium text-right">Net Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {submittedResult.topicScores.map((ts) => (
                      <tr key={`${ts.subject}-${ts.topic}`}>
                        <td className="py-2 pr-3 font-medium">{ts.topic}</td>
                        <td className="py-2 px-3 text-[var(--text-secondary)]">{ts.subject}</td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#1E8E5A]">
                          {ts.correct}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-[#D64545]">
                          {ts.wrong}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {ts.accuracy}%
                        </td>
                        <td className="py-2 pl-2 text-right font-mono tabular-nums text-[var(--accent-gold-text)] font-semibold">
                          {ts.netScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 text-xs">
            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
              <div className="font-semibold text-[#D64545]">Topics to Revise Immediately</div>
              {submittedResult.weakTopics.length === 0 ? (
                <p className="text-[var(--text-secondary)]">
                  No weak topics detected in attempted questions.
                </p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                  {submittedResult.weakTopics.map((wt) => (
                    <li key={wt}>{wt}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="p-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-1.5">
              <div className="font-semibold text-[#1E8E5A]">Strong Topics Confirmed</div>
              {submittedResult.strongTopics.length === 0 ? (
                <p className="text-[var(--text-secondary)]">
                  Attempt more questions accurately to lock in strong topics.
                </p>
              ) : (
                <ul className="list-disc pl-4 space-y-1 text-[var(--text-secondary)]">
                  {submittedResult.strongTopics.map((st) => (
                    <li key={st}>{st}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {aiError && <p className="text-xs text-[#D64545]">{aiError}</p>}

          {aiAnalysis && (
            <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4 text-sm">
              <p className="text-[var(--text-secondary)] leading-relaxed">{aiAnalysis.summary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#1E8E5A]">AI Strengths</div>
                  <ul className="space-y-1 text-[var(--text-secondary)] list-disc pl-4">
                    {aiAnalysis.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#D64545]">Priority Fixes</div>
                  <ul className="space-y-1 text-[var(--text-secondary)] list-disc pl-4">
                    {aiAnalysis.priorityFixes.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                <span className="font-semibold text-[var(--accent-gold-text)]">Pacing: </span>
                {aiAnalysis.timeStrategy}
              </p>
            </div>
          )}
        </div>

        {/* Solution Review */}
        <div className="space-y-3">
          <h2 className="text-base font-semibold">Question-by-Question Review &amp; Shortcuts</h2>
          {testQuestions.map((q, idx) => {
            const picked = answers[q.id];
            const isCorrect = picked === q.correctIndex;
            const isSkipped = picked === undefined;
            return (
              <div key={q.id} className="ocean-glass rounded-[22px] p-5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--text-secondary)]">
                    Q{idx + 1} · {q.subject} · {q.topic}
                  </span>
                  {isSkipped ? (
                    <span className="text-[var(--text-muted)]">Skipped (0)</span>
                  ) : isCorrect ? (
                    <span className="text-[#1E8E5A] inline-flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Correct (+2.0)
                    </span>
                  ) : (
                    <span className="text-[#D64545] inline-flex items-center gap-1">
                      <X className="w-3.5 h-3.5" /> Incorrect (−0.5)
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium">{q.question}</p>
                <div className="text-xs text-[var(--text-secondary)]">
                  Correct Answer: <span className="text-[#1E8E5A]">{q.options[q.correctIndex]}</span>
                  {!isSkipped && !isCorrect && (
                    <span className="text-[#D64545] ml-3">Your Answer: {q.options[picked]}</span>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">{q.explanation}</p>
                <p className="text-xs font-mono text-[var(--accent-gold-text)]">
                  Shortcut: {q.shortcut}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // ================= REAL SSC CBT INTERFACE =================
  if (activeTest && testQuestions.length > 0) {
    const q = testQuestions[currentIdx];
    const selected = answers[q.id];
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-4 pb-10">
        {/* Top SSC Section Switcher & Live Timer */}
        <div className="ocean-glass rounded-[22px] px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {testSections.map((sec) => {
              const firstIdx = testQuestions.findIndex((item) => item.subject === sec);
              const isCurSec = q.subject === sec;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    if (firstIdx >= 0) goToIndex(firstIdx);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    isCurSec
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
            <span className="text-xs font-mono text-[var(--text-secondary)] hidden sm:inline tabular-nums">
              {answeredCount}/{testQuestions.length} Answered · +2.0 / −0.5
            </span>
            <div className="flex items-center gap-1.5 font-mono text-base text-[var(--accent-gold-text)] tabular-nums">
              <Clock className="w-4 h-4" />
              {formatTime(secondsLeft)}
            </div>
            <button
              type="button"
              onClick={handleSubmitTest}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
            >
              Submit Test
            </button>
          </div>
        </div>

        {/* Two-Column Real SSC Workspace: Question Left + Question Palette Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 ocean-glass rounded-[22px] p-6 space-y-6">
            <div className="flex items-center justify-between text-xs border-b border-[var(--border-hairline)] pb-3">
              <span className="font-mono font-semibold text-[var(--accent-gold-text)]">
                Question No. {currentIdx + 1} / {testQuestions.length} · {q.subject}
              </span>
              <span className="text-[var(--text-muted)] font-mono">
                {q.topic} · +2.0 / −0.5
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-medium leading-relaxed whitespace-pre-line">
              {q.question}
            </h2>

            <div className="space-y-2.5">
              {q.options.map((opt, idx) => {
                const isSelected = selected === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: idx }))}
                    className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm transition-colors flex items-start gap-3 ${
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
                    setMarked((prev) => ({ ...prev, [q.id]: true }));
                    if (currentIdx < testQuestions.length - 1) goToIndex(currentIdx + 1);
                  }}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--accent-gold)] text-[var(--accent-gold-text)] hover:bg-[var(--accent-gold-soft)] inline-flex items-center gap-1.5"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Mark for Review &amp; Next
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => {
                      const next = { ...prev };
                      delete next[q.id];
                      return next;
                    });
                    setMarked((prev) => ({ ...prev, [q.id]: false }));
                  }}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg ocean-btn-outline"
                >
                  Clear
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMarked((prev) => ({ ...prev, [q.id]: false }));
                  if (currentIdx < testQuestions.length - 1) {
                    goToIndex(currentIdx + 1);
                  } else {
                    void handleSubmitTest();
                  }
                }}
                className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
              >
                {currentIdx < testQuestions.length - 1 ? 'Save & Next' : 'Finish & Auto Analyze'}
              </button>
            </div>
          </div>

          {/* SSC Question Palette */}
          <aside className="lg:col-span-4 ocean-glass rounded-[22px] p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">Question Palette</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any number to jump directly.
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {testQuestions.map((item, idx) => {
                const st = getPaletteStatus(item.id);
                const isCur = idx === currentIdx;
                let style = 'border-[var(--border-hairline)] text-[var(--text-secondary)]';
                if (st === 'answered') style = 'bg-[#1E8E5A] text-white border-[#1E8E5A] font-semibold';
                else if (st === 'not-answered')
                  style = 'bg-[#D64545] text-white border-[#D64545] font-semibold';
                else if (st === 'marked')
                  style = 'bg-[#C6A769] text-white border-[#C6A769] font-semibold';
                else if (st === 'answered-marked')
                  style =
                    'bg-[#1E8E5A] text-white border-[#C6A769] ring-2 ring-[#C6A769] font-semibold';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className={`h-8 rounded-md border text-xs font-mono tabular-nums ${style} ${
                      isCur ? 'ring-2 ring-[var(--text-primary)]' : ''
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
                <span className="w-3 h-3 rounded bg-[#C6A769] inline-block" />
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

  // ================= MOCK SUITE LANDING (25Q / 50Q / 100Q + DAILY QUICK) =================
  const fullLengthMocks = MOCK_TESTS.filter((m) => m.mode !== 'section');
  const sectionMocks = MOCK_TESTS.filter((m) => m.mode === 'section');

  return (
    <div className="space-y-8 pb-10">
      <div className="pb-6 border-b border-[var(--border-hairline)]">
        <p className="text-xs font-mono text-[var(--accent-gold-text)]">
          Real SSC Interface · +2.0 / −0.5 Negative Marking · Auto Analysis
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
          Mock Tests (25 · 50 · 100 Questions)
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Choose 25-question, 50-question, or full 100-question SSC Tier-1 papers with section switching, question palette, negative marking, and instant auto analysis.
        </p>
      </div>

      {/* Primary 25Q / 50Q / 100Q SSC Tier-1 Mock Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {fullLengthMocks.map((test) => {
          const recapOpen = Boolean(openRecapIds[test.id]);
          const sectionRecap = getRecapCardsForContext('All', '', 2);
          return (
            <article
              key={test.id}
              className="ocean-glass-elevated rounded-[22px] p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-2.5">
                <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                  {test.questionIds.length} Questions · {test.durationMinutes} min ·{' '}
                  {test.questionIds.length * 2} Marks
                </div>
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">{test.title}</h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {test.description}
                </p>

                {recapOpen && (
                  <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    {sectionRecap.map((c) => (
                      <div key={c.id} className="text-xs">
                        <div className="font-semibold">{c.title}</div>
                        <div className="font-mono text-[11px] text-[var(--text-secondary)]">
                          {c.formula}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() =>
                    setOpenRecapIds((prev) => ({ ...prev, [test.id]: !prev[test.id] }))
                  }
                  className="text-xs text-[var(--accent-gold-text)] underline underline-offset-4"
                >
                  {recapOpen ? 'Hide Recap' : 'Formula Recap'}
                </button>
                <button
                  type="button"
                  onClick={() => startTest(test)}
                  className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
                >
                  Start {test.questionIds.length}Q Mock
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Daily Quick Revision Test */}
      <section className="ocean-glass rounded-[22px] p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--accent-gold-text)]">
              <Zap className="w-3.5 h-3.5" strokeWidth={1.5} />
              <span>Daily Quick Revision Test · 12 High-Yield Qs · 8 min</span>
            </div>
            <h2 className="text-lg font-semibold">{dailyQuickTest.title}</h2>
            <p className="text-xs text-[var(--text-secondary)]">{dailyQuickTest.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDailyRecap((v) => !v)}
              className="px-3.5 py-2 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#C6A769]" />
              {showDailyRecap ? 'Hide Recap' : 'Recap First'}
            </button>
            <button
              type="button"
              onClick={() => startTest(dailyQuickTest)}
              className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
            >
              Start Daily Quick Test
            </button>
          </div>
        </div>
        {showDailyRecap && (
          <div className="pt-3 border-t border-[var(--border-hairline)] grid grid-cols-1 md:grid-cols-2 gap-3">
            {dailyRecapCards.map((card) => (
              <div
                key={card.id}
                className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs space-y-1"
              >
                <div className="font-semibold">{card.title}</div>
                <div className="font-mono text-[var(--text-secondary)]">{card.formula}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 25-Question Section Mocks */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {sectionMocks.map((test) => (
          <article
            key={test.id}
            className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-4"
          >
            <div className="space-y-1.5">
              <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                Section Mock · {test.questionIds.length} Questions · {test.durationMinutes} min
              </div>
              <h3 className="text-base font-semibold">{test.title}</h3>
              <p className="text-xs text-[var(--text-secondary)]">{test.description}</p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-xs font-mono text-[var(--text-muted)]">
                Max: {test.questionIds.length * 2} Marks
              </span>
              <button
                type="button"
                onClick={() => startTest(test)}
                className="px-4 py-2 text-xs rounded-lg ocean-btn-gold"
              >
                Start Section Mock
              </button>
            </div>
          </article>
        ))}
      </div>

      {mockAttempts.length > 0 && (
        <div className="ocean-glass rounded-[22px] p-6 space-y-4">
          <h2 className="text-base font-semibold">Past Mock Attempts</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                  <th className="py-2 pr-4 font-medium">Test</th>
                  <th className="py-2 px-3 font-medium text-right">Score</th>
                  <th className="py-2 px-3 font-medium text-right">Accuracy</th>
                  <th className="py-2 px-3 font-medium text-right">Time</th>
                  <th className="py-2 pl-3 font-medium text-right">Standing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {mockAttempts.map((a, idx) => (
                  <tr key={a.id || idx}>
                    <td className="py-2.5 pr-4 font-medium">{a.testTitle}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--accent-gold-text)]">
                      {a.score}/{a.maxScore}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1E8E5A]">
                      {a.accuracy}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {Math.floor(a.timeSpentSeconds / 60)}m {a.timeSpentSeconds % 60}s
                    </td>
                    <td className="py-2.5 pl-3 text-right text-[var(--text-secondary)]">
                      {a.predictedRankBand}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
