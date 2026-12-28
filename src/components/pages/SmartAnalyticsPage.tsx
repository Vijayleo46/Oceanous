import { useMemo, useState } from 'react';
import { Bot, Check, Sparkles, X } from 'lucide-react';
import type {
  MockAttemptRecord,
  QuestionProgressRecord,
  StudySessionRecord,
  SubjectName,
} from '../../lib/firebase';
import { PYQ_BANK } from '../../data/questions';
import { AccuracyTrajectoryChart } from '../ui/ChartComponents';

interface SmartAnalyticsPageProps {
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
  studySessions: StudySessionRecord[];
  examDate: string;
  dailyTargetQuestions: number;
  dailyTargetMinutes: number;
  onStartRevisionMistakes: () => void;
  onPracticeTopic?: (subject: SubjectName, topicKeyword: string) => void;
}

interface AiWeakAreaPlan {
  diagnosis: string;
  topicsToRevise: Array<{
    subject: string;
    topic: string;
    priority: string;
    reason: string;
    targetQuestions: number;
  }>;
  dailyImprovementPlan: Array<{
    dayLabel: string;
    focus: string;
    actionItem: string;
    minutes: number;
  }>;
  practiceQuestions: Array<{
    subject: string;
    topic: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }>;
}

interface AiSimilarRecommendation {
  patternDiagnosis: string;
  recommendations: Array<{
    subject: string;
    topic: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    shortcut: string;
  }>;
}

const SUBJECTS: SubjectName[] = [
  'Quantitative Aptitude',
  'Reasoning',
  'English',
  'General Awareness',
];

export function SmartAnalyticsPage({
  progressMap,
  mockAttempts,
  studySessions,
  examDate,
  dailyTargetQuestions,
  dailyTargetMinutes,
  onStartRevisionMistakes,
  onPracticeTopic,
}: SmartAnalyticsPageProps) {
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [loadingSim, setLoadingSim] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiWeakAreaPlan | null>(null);
  const [similarRecs, setSimilarRecs] = useState<AiSimilarRecommendation | null>(null);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<number, number>>({});
  const [simAnswers, setSimAnswers] = useState<Record<number, number>>({});

  const analysis = useMemo(() => {
    const entries = Object.values(progressMap);
    const totalAttempts = entries.reduce((acc, e) => acc + e.attempts, 0);
    const totalCorrect = entries.reduce((acc, e) => acc + e.correctCount, 0);
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

    // Revision frequency = repeated attempts (>1 attempt on a question)
    const revisionCount = entries.filter((e) => e.attempts > 1).reduce((acc, e) => acc + (e.attempts - 1), 0);

    // Average speed from mocks
    let totalQMock = 0;
    let totalSecMock = 0;
    for (const m of mockAttempts) {
      const qCount = m.correctCount + m.wrongCount;
      if (qCount > 0) {
        totalQMock += qCount;
        totalSecMock += m.timeSpentSeconds;
      }
    }
    const avgSpeedSec = totalQMock > 0 ? Math.round(totalSecMock / totalQMock) : 34;

    const wrongItems = entries.filter((e) => e.lastWrong);

    const topicPerf: Record<string, { subject: string; topic: string; attempts: number; correct: number; wrongCount: number }> = {};
    for (const item of entries) {
      if (item.attempts === 0) continue;
      const key = `${item.subject}::${item.topic}`;
      if (!topicPerf[key]) {
        topicPerf[key] = { subject: item.subject, topic: item.topic, attempts: 0, correct: 0, wrongCount: 0 };
      }
      topicPerf[key].attempts += item.attempts;
      topicPerf[key].correct += item.correctCount;
      if (item.lastWrong) topicPerf[key].wrongCount += 1;
    }

    const topicRows = Object.values(topicPerf).map((t) => ({
      ...t,
      acc: Math.round((t.correct / t.attempts) * 100),
    }));

    const wrongTopics = topicRows.filter((t) => t.acc < 70 || t.wrongCount > 0).sort((a, b) => a.acc - b.acc);
    const strongTopics = topicRows.filter((t) => t.acc >= 75).sort((a, b) => b.acc - a.acc);

    const accuracyBySubject: Record<string, number> = {};
    for (const subj of SUBJECTS) {
      const subItems = entries.filter((e) => e.subject === subj && e.attempts > 0);
      const att = subItems.reduce((a, b) => a + b.attempts, 0);
      const cor = subItems.reduce((a, b) => a + b.correctCount, 0);
      accuracyBySubject[subj] = att > 0 ? Math.round((cor / att) * 100) : 0;
    }

    const daysRemaining = Math.max(
      1,
      Math.ceil((new Date(`${examDate}T00:00:00`).getTime() - Date.now()) / (1000 * 60 * 60 * 24)),
    );

    const recommendedSets = wrongTopics.slice(0, 4).map((t) => ({
      ...t,
      matchingCount: PYQ_BANK.filter((q) => q.topic === t.topic || q.subject === t.subject).length,
    }));

    return {
      accuracy,
      avgSpeedSec,
      revisionCount,
      wrongItems,
      wrongTopics,
      strongTopics,
      accuracyBySubject,
      daysRemaining,
      recommendedSets,
    };
  }, [progressMap, mockAttempts, examDate]);

  // Build 12-week (84-day) Study Heatmap from studySessions
  const heatmapDays = useMemo(() => {
    const minutesByDate: Record<string, number> = {};
    for (const s of studySessions) {
      minutesByDate[s.dateKey] = (minutesByDate[s.dateKey] || 0) + s.minutes;
    }
    const days: Array<{ dateKey: string; minutes: number; level: number }> = [];
    const today = new Date();
    for (let i = 83; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const mins = minutesByDate[key] || 0;
      const level = mins === 0 ? 0 : mins < 30 ? 1 : mins < 90 ? 2 : mins < 150 ? 3 : 4;
      days.push({ dateKey: key, minutes: mins, level });
    }
    return days;
  }, [studySessions]);

  const mockChartPoints = useMemo(() => {
    const recent = [...mockAttempts].slice(0, 8).reverse();
    if (recent.length === 0) {
      return [
        { label: 'M1', accuracy: 58 },
        { label: 'M2', accuracy: 64 },
        { label: 'M3', accuracy: 71 },
        { label: 'M4', accuracy: 76 },
      ];
    }
    return recent.map((m, idx) => ({
      label: `T${idx + 1}`,
      accuracy: Math.round(m.accuracy),
    }));
  }, [mockAttempts]);

  const handleGeneratePlan = async () => {
    setLoadingPlan(true);
    setError(null);
    setPracticeAnswers({});
    try {
      const payloadTopics =
        analysis.wrongTopics.length > 0
          ? analysis.wrongTopics.slice(0, 6)
          : [
              { subject: 'Quantitative Aptitude', topic: 'Trigonometry & Circle Tangents', wrongCount: 2 },
              { subject: 'English', topic: 'Error Spotting & Conditionals', wrongCount: 2 },
              { subject: 'Reasoning', topic: 'Number Set Analogy', wrongCount: 1 },
            ];

      const resp = await fetch('/api/ai/weak-area-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wrongTopics: payloadTopics,
          accuracyBySubject: analysis.accuracyBySubject,
          daysRemaining: analysis.daysRemaining,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate AI revision plan.');
      }
      setPlan(data as AiWeakAreaPlan);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI revision plan.');
    } finally {
      setLoadingPlan(false);
    }
  };

  const handleRecommendSimilar = async () => {
    setLoadingSim(true);
    setError(null);
    setSimAnswers({});
    try {
      const missedSummaries = analysis.wrongItems
        .slice(0, 5)
        .map((w) => {
          const match = PYQ_BANK.find((q) => q.id === w.questionId);
          return match ? `${match.subject} (${match.topic}): ${match.question}` : `${w.subject} (${w.topic})`;
        });

      const resp = await fetch('/api/ai/similar-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missedQuestions: missedSummaries.length > 0 ? missedSummaries : ['Algebra reciprocal powers and Circle tangents'],
          weakTopics: analysis.wrongTopics.slice(0, 4),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Failed to generate similar recommendations.');
      }
      setSimilarRecs(data as AiSimilarRecommendation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate similar question recommendations.');
    } finally {
      setLoadingSim(false);
    }
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMinutes = studySessions
    .filter((s) => s.dateKey === todayKey)
    .reduce((a, b) => a + b.minutes, 0);
  const solvedCount = Object.values(progressMap).filter((p) => p.attempts > 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · AI Analytics Engine</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            Performance Analytics &amp; Adaptive Coach
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Tracks accuracy, speed, strong vs. weak topics, revision frequency, mock performance, and daily progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onStartRevisionMistakes}
            className="px-3.5 py-2 text-xs font-medium rounded-lg ocean-btn-outline whitespace-nowrap"
          >
            Review Mistakes ({analysis.wrongItems.length})
          </button>
          <button
            type="button"
            disabled={loadingSim}
            onClick={handleRecommendSimilar}
            className="px-3.5 py-2 text-xs font-medium rounded-lg ocean-btn-outline inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50"
          >
            <Bot className="w-3.5 h-3.5 text-[#C8A96A]" />
            {loadingSim ? 'Matching...' : 'Recommend Similar Qs'}
          </button>
          <button
            type="button"
            disabled={loadingPlan}
            onClick={handleGeneratePlan}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-gold disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loadingPlan ? 'Generating Plan...' : 'Build AI Revision Plan'}
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-[#D64545]">{error}</p>}

      {/* 4 Telemetry Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-glass rounded-[22px] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Overall Accuracy</div>
          <div className="text-2xl font-mono font-semibold text-[#1E8E5A] mt-1 tabular-nums">
            {analysis.accuracy}%
          </div>
        </div>
        <div className="ocean-glass rounded-[22px] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Average Speed</div>
          <div className="text-2xl font-mono font-semibold mt-1 tabular-nums">
            {analysis.avgSpeedSec}s / Q
          </div>
        </div>
        <div className="ocean-glass rounded-[22px] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Revision Frequency</div>
          <div className="text-2xl font-mono font-semibold text-[var(--accent-gold-text)] mt-1 tabular-nums">
            {analysis.revisionCount} re-drills
          </div>
        </div>
        <div className="ocean-glass rounded-[22px] p-5">
          <div className="text-xs text-[var(--text-secondary)]">Mocks Completed</div>
          <div className="text-2xl font-mono font-semibold mt-1 tabular-nums">
            {mockAttempts.length}
          </div>
        </div>
      </div>

      {/* 12-Week Study Heatmap + Daily Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 ocean-glass rounded-[22px] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold">Daily Learning Progress (Last 12 Weeks)</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Daily focus minutes logged across PYQs and timed sprints
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <span>Less</span>
              <span className="w-3 h-3 rounded-sm bg-[#ECE6DA] dark:bg-white/10" />
              <span className="w-3 h-3 rounded-sm bg-[#C8A96A]/30" />
              <span className="w-3 h-3 rounded-sm bg-[#C8A96A]/60" />
              <span className="w-3 h-3 rounded-sm bg-[#C8A96A]" />
              <span className="w-3 h-3 rounded-sm bg-[#1E8E5A]" />
              <span>More</span>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-1.5 pt-2">
            {heatmapDays.map((day) => {
              let bg = 'bg-[#ECE6DA] dark:bg-white/10';
              if (day.level === 1) bg = 'bg-[#C8A96A]/30';
              else if (day.level === 2) bg = 'bg-[#C8A96A]/60';
              else if (day.level === 3) bg = 'bg-[#C8A96A]';
              else if (day.level === 4) bg = 'bg-[#1E8E5A]';
              return (
                <div
                  key={day.dateKey}
                  title={`${day.dateKey}: ${day.minutes} min`}
                  className={`h-4 rounded-sm transition-colors ${bg}`}
                />
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-5">
          <h2 className="text-base font-semibold">Daily Targets</h2>
          <div className="space-y-4 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Questions Solved</span>
                <span className="font-mono tabular-nums">
                  {solvedCount} / {dailyTargetQuestions}
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--accent-gold)]"
                  style={{ width: `${Math.min(100, (solvedCount / Math.max(1, dailyTargetQuestions)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Minutes Studied Today</span>
                <span className="font-mono tabular-nums">
                  {todayMinutes} / {dailyTargetMinutes}m
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#1E8E5A]"
                  style={{ width: `${Math.min(100, (todayMinutes / Math.max(1, dailyTargetMinutes)) * 100)}%` }}
                />
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-hairline)] flex justify-between text-[var(--text-secondary)]">
              <span>Exam Countdown</span>
              <span className="font-mono text-[var(--accent-gold-text)]">{analysis.daysRemaining} days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Mock Test Performance + Strong vs Weak Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-3">
          <h2 className="text-base font-semibold">Mock Test Performance</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Accuracy progression across recent timed tests
          </p>
          <AccuracyTrajectoryChart points={mockChartPoints} />
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-4">
          <h2 className="text-base font-semibold">Weak Topics (&lt; 70%)</h2>
          {analysis.wrongTopics.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              No mistake clusters logged yet. Practice questions or run AI recommendations.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {analysis.wrongTopics.slice(0, 6).map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{item.topic}</div>
                    <div className="text-[var(--text-muted)]">{item.subject}</div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-mono text-[#D64545] tabular-nums">{item.acc}%</span>
                    {onPracticeTopic && (
                      <button
                        type="button"
                        onClick={() =>
                          onPracticeTopic(item.subject as SubjectName, item.topic.split(' ')[0])
                        }
                        className="text-[var(--accent-gold-text)] underline underline-offset-4"
                      >
                        Revise
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-4">
          <h2 className="text-base font-semibold">Strong Topics (&ge; 75%)</h2>
          {analysis.strongTopics.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Solve PYQs accurately across topics to populate your high-confidence zones.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {analysis.strongTopics.slice(0, 6).map((item, idx) => (
                <div key={idx} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-medium">{item.topic}</div>
                    <div className="text-[var(--text-muted)]">{item.subject}</div>
                  </div>
                  <span className="font-mono text-[#1E8E5A] tabular-nums">{item.acc}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Adaptive Mistake-Based Similar Questions */}
      {similarRecs && (
        <div className="ocean-glass rounded-[22px] p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[var(--accent-gold-text)]">
              AI Recommended Practice for Your Mistakes
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {similarRecs.patternDiagnosis}
            </p>
          </div>
          <div className="space-y-5">
            {similarRecs.recommendations.map((rec, idx) => {
              const chosen = simAnswers[idx];
              const answered = chosen !== undefined;
              return (
                <div
                  key={idx}
                  className="pt-4 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
                >
                  <div className="text-xs font-mono text-[var(--accent-gold-text)]">
                    {rec.subject} · {rec.topic}
                  </div>
                  <p className="text-sm font-medium">{rec.prompt}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {rec.options.map((opt, oIdx) => {
                      const isChosen = chosen === oIdx;
                      const isRight = oIdx === rec.correctIndex;
                      let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                      if (answered) {
                        if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                        else if (isChosen) cls = 'border-[#D64545] bg-[#D64545]/10';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setSimAnswers((p) => ({ ...p, [idx]: oIdx }))}
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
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
                    <div className="text-xs space-y-1 text-[var(--text-secondary)]">
                      <p>{rec.explanation}</p>
                      <p className="text-[var(--accent-gold-text)] font-mono">Shortcut: {rec.shortcut}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* AI Revision Plan */}
      {plan && (
        <div className="space-y-6">
          <div className="ocean-glass rounded-[22px] p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[var(--accent-gold-text)]">AI Revision Plan</h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{plan.diagnosis}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[var(--border-hairline)]">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Priority Topics to Revise</h3>
                <div className="space-y-3">
                  {plan.topicsToRevise.map((t, i) => (
                    <div key={i} className="pb-3 border-b border-[var(--border-hairline)] last:border-b-0 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {t.topic} · {t.subject}
                        </span>
                        <span className="font-mono text-[var(--accent-gold-text)]">
                          {t.priority} · {t.targetQuestions} Qs
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{t.reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Daily Schedule</h3>
                <div className="space-y-3">
                  {plan.dailyImprovementPlan.map((d, i) => (
                    <div key={i} className="pb-3 border-b border-[var(--border-hairline)] last:border-b-0 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">
                          {d.dayLabel} · {d.focus}
                        </span>
                        <span className="font-mono text-[#1E8E5A]">{d.minutes} min</span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{d.actionItem}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {plan.practiceQuestions?.length > 0 && (
            <div className="ocean-glass rounded-[22px] p-6 space-y-4">
              <h2 className="text-base font-semibold">AI Recommended Practice Set</h2>
              <div className="space-y-5">
                {plan.practiceQuestions.map((pq, idx) => {
                  const chosen = practiceAnswers[idx];
                  const answered = chosen !== undefined;
                  return (
                    <div
                      key={idx}
                      className="pt-4 border-t border-[var(--border-hairline)] first:border-t-0 first:pt-0 space-y-3"
                    >
                      <div className="text-xs text-[var(--accent-gold-text)] font-mono">
                        {pq.subject} · {pq.topic}
                      </div>
                      <p className="text-sm font-medium">{pq.prompt}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {pq.options.map((opt, optIdx) => {
                          const isChosen = chosen === optIdx;
                          const isRight = optIdx === pq.correctIndex;
                          let cls = 'border-[var(--border-hairline)] hover:border-[var(--accent-gold)]';
                          if (answered) {
                            if (isRight) cls = 'border-[#1E8E5A] bg-[#1E8E5A]/10';
                            else if (isChosen) cls = 'border-[#D64545] bg-[#D64545]/10';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() =>
                                setPracticeAnswers((prev) => ({ ...prev, [idx]: optIdx }))
                              }
                              className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 ${cls}`}
                            >
                              <span>
                                {String.fromCharCode(65 + optIdx)}. {opt}
                              </span>
                              {answered && isRight && <Check className="w-3.5 h-3.5 text-[#1E8E5A]" />}
                              {answered && isChosen && !isRight && (
                                <X className="w-3.5 h-3.5 text-[#D64545]" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                      {answered && (
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{pq.explanation}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
