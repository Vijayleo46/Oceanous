import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Play, Pause, RotateCcw, Plus, ArrowUpRight, Check } from 'lucide-react';
import type {
  MockAttemptRecord,
  QuestionProgressRecord,
  StudySessionRecord,
  SubjectName,
  UserProfileRecord,
} from '../../lib/firebase';
import { PYQ_BANK } from '../../data/questions';
import { AnimatedCounter } from '../AnimatedCounter';
import { CountdownTimer } from '../ui/CountdownTimer';
import { ProgressRing } from '../ui/ProgressRing';
import {
  AccuracyTrajectoryChart,
  DailyStudyBarChart,
  SubjectMasteryBars,
} from '../ui/ChartComponents';
import { Leaderboard } from '../ui/Leaderboard';
import type { NavPage } from '../../types/navigation';

export type { NavPage };

interface DashboardPageProps {
  profile: UserProfileRecord;
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
  studySessions: StudySessionRecord[];
  isAuthenticated: boolean;
  currentUserId?: string | null;
  revisionCount?: number;
  onUpdateTargets: (updates: {
    examDate?: string;
    dailyTargetQuestions?: number;
    dailyTargetMinutes?: number;
  }) => Promise<void>;
  onLogStudySession: (
    subject: SubjectName | 'Mixed Revision',
    minutes: number,
    notes: string,
  ) => Promise<void>;
  onNavigate: (page: NavPage) => void;
  onPracticeTopic?: (subject: SubjectName, topicKeyword: string) => void;
}

const SUBJECTS: SubjectName[] = [
  'Quantitative Aptitude',
  'Reasoning',
  'English',
  'General Awareness',
];

export function DashboardPage({
  profile,
  progressMap,
  mockAttempts,
  studySessions,
  isAuthenticated,
  currentUserId,
  revisionCount = 0,
  onUpdateTargets,
  onLogStudySession,
  onNavigate,
  onPracticeTopic,
}: DashboardPageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [studySubject, setStudySubject] = useState<SubjectName | 'Mixed Revision'>('Quantitative Aptitude');
  const [studyNotes, setStudyNotes] = useState('');
  const [manualMinutes, setManualMinutes] = useState('30');
  const [savingStudy, setSavingStudy] = useState(false);
  const [editingTargets, setEditingTargets] = useState(false);
  const [examDateDraft, setExamDateDraft] = useState(profile.examDate);
  const [targetQDraft, setTargetQDraft] = useState(String(profile.dailyTargetQuestions));
  const [targetMinDraft, setTargetMinDraft] = useState(String(profile.dailyTargetMinutes));
  const [targetSavedNotice, setTargetSavedNotice] = useState(false);

  useEffect(() => {
    setExamDateDraft(profile.examDate);
    setTargetQDraft(String(profile.dailyTargetQuestions));
    setTargetMinDraft(String(profile.dailyTargetMinutes));
  }, [profile]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.dash-reveal', {
        y: 14,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, containerRef);
    return () => ctx.revert();
  }, []);

  const stats = useMemo(() => {
    const entries = Object.values(progressMap);
    const totalAttempts = entries.reduce((acc, item) => acc + item.attempts, 0);
    const totalCorrect = entries.reduce((acc, item) => acc + item.correctCount, 0);
    const solvedCount = entries.filter((item) => item.attempts > 0).length;
    const wrongCount = entries.filter((item) => item.lastWrong).length;
    const overallAccuracy = totalAttempts > 0 ? (totalCorrect / totalAttempts) * 100 : 0;

    // Average speed from mock attempts (sec per attempted question)
    let totalQMocked = 0;
    let totalSecMocked = 0;
    for (const m of mockAttempts) {
      const qCount = m.correctCount + m.wrongCount;
      if (qCount > 0) {
        totalQMocked += qCount;
        totalSecMocked += m.timeSpentSeconds;
      }
    }
    const avgSecondsPerQuestion = totalQMocked > 0 ? Math.round(totalSecMocked / totalQMocked) : 34;

    // Topic breakdown for Weak & Strong Topics
    const topicPerf: Record<string, { subject: string; topic: string; attempts: number; correct: number }> = {};
    for (const e of entries) {
      if (e.attempts === 0) continue;
      const key = `${e.subject}::${e.topic}`;
      if (!topicPerf[key]) {
        topicPerf[key] = { subject: e.subject, topic: e.topic, attempts: 0, correct: 0 };
      }
      topicPerf[key].attempts += e.attempts;
      topicPerf[key].correct += e.correctCount;
    }

    const topicList = Object.values(topicPerf).map((t) => ({
      ...t,
      acc: Math.round((t.correct / t.attempts) * 100),
    }));
    const weakTopics = topicList.filter((t) => t.acc < 70).sort((a, b) => a.acc - b.acc).slice(0, 4);
    const strongTopics = topicList.filter((t) => t.acc >= 70).sort((a, b) => b.acc - a.acc).slice(0, 4);

    // Study streak calculation
    const sessionDates = new Set(studySessions.map((s) => s.dateKey));
    let streakDays = 0;
    const d = new Date();
    for (let i = 0; i < 60; i++) {
      const key = d.toISOString().slice(0, 10);
      if (sessionDates.has(key)) {
        streakDays++;
        d.setDate(d.getDate() - 1);
      } else if (i === 0) {
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }

    const todayKey = new Date().toISOString().slice(0, 10);
    const todayMinutes = studySessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((acc, s) => acc + s.minutes, 0);
    const totalStudyMinutes = studySessions.reduce((acc, s) => acc + s.minutes, 0);

    const subjectBreakdown = SUBJECTS.map((subj) => {
      const subItems = entries.filter((e) => e.subject === subj && e.attempts > 0);
      const subAttempts = subItems.reduce((a, b) => a + b.attempts, 0);
      const subCorrect = subItems.reduce((a, b) => a + b.correctCount, 0);
      const accuracy = subAttempts > 0 ? (subCorrect / subAttempts) * 100 : null;
      const totalInBank = PYQ_BANK.filter((q) => q.subject === subj).length;
      return {
        subject: subj,
        attemptedQuestions: subItems.length,
        totalInBank,
        accuracy,
      };
    });

    const revisionPct = Math.min(
      100,
      Math.round((solvedCount / Math.max(1, PYQ_BANK.length)) * 100),
    );

    return {
      totalAttempts,
      solvedCount,
      revisionPct,
      wrongCount,
      overallAccuracy,
      avgSecondsPerQuestion,
      weakTopics,
      strongTopics,
      streakDays,
      todayMinutes,
      totalStudyMinutes,
      subjectBreakdown,
    };
  }, [progressMap, mockAttempts, studySessions]);

  const dailyGoalPct = Math.min(
    100,
    Math.round((stats.solvedCount / Math.max(1, profile.dailyTargetQuestions)) * 100),
  );

  const bookmarksCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.bookmarked).length,
    [progressMap],
  );

  const xpTotal = useMemo(
    () =>
      stats.solvedCount * 20 +
      mockAttempts.length * 100 +
      Math.round(stats.totalStudyMinutes * 1.5),
    [stats.solvedCount, mockAttempts.length, stats.totalStudyMinutes],
  );

  const rankTitle =
    xpTotal >= 1500
      ? 'Grandmaster Scholar'
      : xpTotal >= 750
        ? 'Tier-1 Strategist'
        : xpTotal >= 250
          ? 'Focused Challenger'
          : 'Oceanous Initiate';

  // Build recent chart points from mockAttempts (chronological)
  const chartPoints = useMemo(() => {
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

  const weeklyStudyDays = useMemo(() => {
    const days: Array<{ label: string; minutes: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - i);
      const key = dt.toISOString().slice(0, 10);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
      const mins = studySessions
        .filter((s) => s.dateKey === key)
        .reduce((acc, s) => acc + s.minutes, 0);
      days.push({ label, minutes: mins });
    }
    return days;
  }, [studySessions]);

  const formatTimer = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleSaveTimerSession = async () => {
    const mins = Math.max(1, Math.round(elapsedSeconds / 60));
    setSavingStudy(true);
    try {
      await onLogStudySession(studySubject, mins, studyNotes || 'Focused sprint');
      setTimerRunning(false);
      setElapsedSeconds(0);
      setStudyNotes('');
    } finally {
      setSavingStudy(false);
    }
  };

  const handleLogManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Number(manualMinutes);
    if (!Number.isFinite(mins) || mins < 1 || mins > 600) return;
    setSavingStudy(true);
    try {
      await onLogStudySession(studySubject, Math.round(mins), studyNotes || 'Logged study block');
      setStudyNotes('');
    } finally {
      setSavingStudy(false);
    }
  };

  const handleSaveTargets = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateTargets({
      examDate: examDateDraft,
      dailyTargetQuestions: Number(targetQDraft) || 60,
      dailyTargetMinutes: Number(targetMinDraft) || 180,
    });
    setEditingTargets(false);
    setTargetSavedNotice(true);
    window.setTimeout(() => setTargetSavedNotice(false), 2500);
  };

  return (
    <div ref={containerRef} className="space-y-8">
      {/* Header */}
      <section className="dash-reveal flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[var(--border-hairline)]">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--accent-gold-text)]">
              {profile.displayName}
            </span>
            <span className="text-xs font-mono text-[var(--text-secondary)]">
              · Performance Dashboard
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Prepare Smarter. Perform Better.
          </h1>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Track Study Hours, Accuracy, Speed, Daily Progress, Revision Completion, Today&apos;s
            Goal, and Weak vs. Strong Areas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-outline whitespace-nowrap"
          >
            Smart Revision
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mocks')}
            className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Quick Mock
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* 5-Column Core KPI Strip: Accuracy, Speed, Revision Progress, Today's Goal, Study Streak */}
      <section className="dash-reveal grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
        <div className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Accuracy</span>
            <span className="font-mono tabular-nums">{stats.totalAttempts} tries</span>
          </div>
          <div className="text-3xl font-semibold text-[#1E8E5A]">
            <AnimatedCounter value={stats.overallAccuracy} decimals={1} suffix="%" />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {stats.wrongCount} incorrect queued
          </p>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Speed</span>
            <span className="font-mono">Target &le; 35s</span>
          </div>
          <div className="text-3xl font-semibold">
            <AnimatedCounter value={stats.avgSecondsPerQuestion} suffix="s / Q" />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            {mockAttempts.length > 0 ? `Across ${mockAttempts.length} mocks` : 'Baseline Tier-1 pace'}
          </p>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Revision Completion</span>
            <span className="font-mono tabular-nums">
              {stats.solvedCount}/{PYQ_BANK.length}
            </span>
          </div>
          <div className="text-3xl font-semibold text-[var(--accent-gold-text)]">
            <AnimatedCounter value={stats.revisionPct} suffix="%" />
          </div>
          <div className="w-full h-1.5 ocean-progress-track">
            <div
              className="h-full ocean-progress-fill"
              style={{ width: `${stats.revisionPct}%` }}
            />
          </div>
        </div>

        <div className="ocean-glass rounded-[24px] p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Today&apos;s Goal · Daily Progress</span>
            <button
              type="button"
              onClick={() => setEditingTargets((v) => !v)}
              className="text-xs text-[var(--accent-gold-text)] hover:text-[var(--accent-gold-hover)] transition-colors duration-400 whitespace-nowrap"
            >
              {editingTargets ? 'Cancel' : 'Edit'}
            </button>
          </div>
          <div className="text-3xl font-semibold">
            <AnimatedCounter value={dailyGoalPct} suffix="%" />
          </div>
          <div className="w-full h-1.5 ocean-progress-track">
            <div
              className="h-full ocean-progress-fill"
              style={{ width: `${dailyGoalPct}%` }}
            />
          </div>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Study Hours</span>
            <span className="font-mono tabular-nums">{stats.streakDays}d streak</span>
          </div>
          <div className="text-3xl font-semibold text-[var(--accent-gold-text)]">
            <AnimatedCounter
              value={Number((stats.totalStudyMinutes / 60).toFixed(1))}
              decimals={1}
              suffix=" hrs"
            />
          </div>
          <p className="text-xs text-[var(--text-muted)]">
            Today: {stats.todayMinutes} / {profile.dailyTargetMinutes} min
          </p>
        </div>
      </section>

      {editingTargets && (
        <form
          onSubmit={handleSaveTargets}
          className="ocean-glass-elevated rounded-[22px] p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <label className="block space-y-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Exam Target Date</span>
            <input
              type="date"
              value={examDateDraft}
              onChange={(e) => setExamDateDraft(e.target.value)}
              className="w-full ocean-input rounded-xl px-3 py-2 text-sm"
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Daily Question Goal</span>
            <input
              type="number"
              min={5}
              max={500}
              value={targetQDraft}
              onChange={(e) => setTargetQDraft(e.target.value)}
              className="w-full ocean-input rounded-xl px-3 py-2 text-sm font-mono"
              required
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs text-[var(--text-secondary)]">Daily Study Minutes</span>
            <input
              type="number"
              min={15}
              max={960}
              value={targetMinDraft}
              onChange={(e) => setTargetMinDraft(e.target.value)}
              className="w-full ocean-input rounded-xl px-3 py-2 text-sm font-mono"
              required
            />
          </label>
          <button type="submit" className="px-4 py-2 text-xs rounded-xl ocean-btn-gold whitespace-nowrap">
            Save Goals
          </button>
        </form>
      )}

      {targetSavedNotice && (
        <div className="text-xs text-[#1E8E5A] inline-flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5" strokeWidth={1.5} /> Daily goals updated
        </div>
      )}

      {/* Progress Chart + Weak & Strong Topics */}
      <section className="dash-reveal grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Accuracy Progress Chart */}
        <div className="lg:col-span-7 ocean-glass rounded-[22px] p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h2 className="text-lg font-semibold">Progress Charts & Subject Balance</h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {mockAttempts.length > 0
                  ? 'Recent timed mock accuracy trajectory'
                  : 'Sample trajectory — complete a mock test to plot your live curve'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs text-[var(--accent-gold-text)] underline underline-offset-4 whitespace-nowrap"
            >
              Smart Analytics
            </button>
          </div>

          {/* Animated Accuracy Trajectory */}
          <AccuracyTrajectoryChart points={chartPoints} />

          {/* Daily Study Minutes + Subject Mastery */}
          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-medium text-[var(--text-primary)]">7-Day Study Volume</span>
              <span className="font-mono">{stats.totalStudyMinutes} min cumulative</span>
            </div>
            <DailyStudyBarChart days={weeklyStudyDays} />
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)]">
            <SubjectMasteryBars
              rows={stats.subjectBreakdown.map((r) => ({
                subject: r.subject,
                accuracy: r.accuracy,
                attempted: r.attemptedQuestions,
              }))}
            />
          </div>
        </div>

        {/* Weak & Strong Topics + Study Timer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
            <h2 className="text-base font-semibold">Weak Areas vs. Strong Areas</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2">
                <div className="font-medium text-[#D64545]">Weak Areas (&lt; 70%)</div>
                {stats.weakTopics.length === 0 ? (
                  <p className="text-[var(--text-muted)]">No weak areas detected yet.</p>
                ) : (
                  stats.weakTopics.map((t, i) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-[var(--border-hairline)] gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onPracticeTopic
                            ? onPracticeTopic(t.subject as SubjectName, t.topic.split(' ')[0])
                            : onNavigate('pyq')
                        }
                        className="truncate pr-2 text-left hover:text-[var(--accent-gold-text)] transition-colors"
                        title="Open topic revision set"
                      >
                        {t.topic}
                      </button>
                      <span className="font-mono text-[#D64545] tabular-nums shrink-0">{t.acc}%</span>
                    </div>
                  ))
                )}
              </div>

              <div className="space-y-2">
                <div className="font-medium text-[#1E8E5A]">Strong Areas (&ge; 70%)</div>
                {stats.strongTopics.length === 0 ? (
                  <p className="text-[var(--text-muted)]">Solve PYQs to highlight strengths.</p>
                ) : (
                  stats.strongTopics.map((t, i) => (
                    <div key={i} className="flex items-center justify-between py-1 border-b border-[var(--border-hairline)]">
                      <span className="truncate pr-2">{t.topic}</span>
                      <span className="font-mono text-[#1E8E5A] tabular-nums">{t.acc}%</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">Study Timer</h2>
              <span className="text-xl font-mono font-semibold tabular-nums">
                {formatTimer(elapsedSeconds)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                aria-label={timerRunning ? 'Pause timer' : 'Start timer'}
                className="px-3.5 py-2 rounded-lg ocean-btn-gold text-xs inline-flex items-center gap-1.5"
              >
                {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {timerRunning ? 'Pause' : 'Start Focus'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="Reset timer"
                className="p-2 rounded-lg ocean-btn-outline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              {elapsedSeconds >= 30 && (
                <button
                  type="button"
                  disabled={savingStudy}
                  onClick={handleSaveTimerSession}
                  className="px-3 py-2 text-xs rounded-lg ocean-btn-outline"
                >
                  Save Session
                </button>
              )}
            </div>

            <form onSubmit={handleLogManual} className="grid grid-cols-12 gap-2 pt-2 border-t border-[var(--border-hairline)]">
              <select
                value={studySubject}
                onChange={(e) => setStudySubject(e.target.value as SubjectName | 'Mixed Revision')}
                className="col-span-6 ocean-input rounded-lg px-2.5 py-1.5 text-xs"
              >
                <option value="Quantitative Aptitude">Quant</option>
                <option value="Reasoning">Reasoning</option>
                <option value="English">English</option>
                <option value="General Awareness">GA</option>
                <option value="Mixed Revision">Mixed</option>
              </select>
              <input
                type="number"
                min={1}
                max={600}
                value={manualMinutes}
                onChange={(e) => setManualMinutes(e.target.value)}
                className="col-span-3 ocean-input rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={savingStudy}
                className="col-span-3 ocean-btn-gold rounded-lg text-xs inline-flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Log
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Exam Countdown, Progress Rings, Recent Tests & Bookmarks Summary */}
      <section className="dash-reveal grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4">
          <CountdownTimer examDate={profile.examDate} />
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 flex items-center justify-around gap-4">
          <ProgressRing
            value={stats.revisionPct}
            color="#C6A769"
            label={`${stats.revisionPct}%`}
            sublabel="Revision"
          />
          <ProgressRing
            value={stats.overallAccuracy}
            color="#1E8E5A"
            label={`${stats.overallAccuracy.toFixed(0)}%`}
            sublabel="Accuracy"
          />
          <div className="space-y-1 text-xs">
            <div className="text-[var(--text-secondary)]">Standing</div>
            <div className="font-semibold text-[var(--accent-gold-text)]">{xpTotal} XP</div>
            <div className="text-[var(--text-muted)]">
              {bookmarksCount} saved · {revisionCount} notes
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 ocean-glass rounded-[22px] p-6 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">Recent Mock Tests</span>
            <button
              type="button"
              onClick={() => onNavigate('mocks')}
              className="text-[var(--accent-gold-text)] underline underline-offset-4"
            >
              View All
            </button>
          </div>
          {mockAttempts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No completed mocks yet. Launch a full or sectional mock to record results.
            </p>
          ) : (
            <div className="space-y-2 text-xs">
              {mockAttempts.slice(0, 3).map((m, idx) => (
                <div
                  key={m.id || idx}
                  className="flex items-center justify-between py-1.5 border-b border-[var(--border-hairline)] last:border-b-0"
                >
                  <span className="truncate pr-2">{m.testTitle}</span>
                  <span className="font-mono text-[#1E8E5A] shrink-0">
                    {m.score}/{m.maxScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Live Scholar Leaderboard */}
      <section className="dash-reveal">
        <Leaderboard
          currentUserId={currentUserId}
          isAuthenticated={isAuthenticated}
          localSummary={{
            displayName: profile.displayName,
            xp: xpTotal,
            accuracy: Number(stats.overallAccuracy.toFixed(1)),
            solvedCount: stats.solvedCount,
            streakDays: stats.streakDays,
            rankTitle,
          }}
        />
      </section>
    </div>
  );
}
