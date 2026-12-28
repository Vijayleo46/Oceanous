import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { MagneticButton, TiltGlassCard } from '../MotionPrimitives';
import { buildDailyQuickRevisionTest, PYQ_BANK } from '../../data/questions';
import type {
  MockAttemptRecord,
  QuestionProgressRecord,
  StudySessionRecord,
  SubjectName,
} from '../../lib/firebase';
import type { NavPage } from '../../types/navigation';
import type { HubTab } from './RevisionHubPage';

interface LandingPageProps {
  displayName?: string;
  onNavigate: (page: NavPage) => void;
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
  studySessions?: StudySessionRecord[];
  dailyTargetQuestions?: number;
  dailyTargetMinutes?: number;
  onStartFocusPractice: (opts: {
    subject?: 'All' | SubjectName;
    topic?: string;
    questionId?: string;
    mostImportantOnly?: boolean;
  }) => void;
  onOpenRevisionTab: (tab: HubTab) => void;
  onStartMockLength?: (testId: string) => void;
  onOpenSubject?: (subject: SubjectName) => void;
}

const SUBJECTS: SubjectName[] = [
  'English',
  'Reasoning',
  'Quantitative Aptitude',
  'General Awareness',
];

const DEADLINE_KEY = 'oceanous_48h_deadline_v1';
const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

function readOrInitDeadline(): number {
  try {
    const raw = localStorage.getItem(DEADLINE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > Date.now()) {
        return parsed;
      }
    }
    const fresh = Date.now() + FORTY_EIGHT_HOURS_MS;
    localStorage.setItem(DEADLINE_KEY, String(fresh));
    return fresh;
  } catch {
    return Date.now() + FORTY_EIGHT_HOURS_MS;
  }
}

export function LandingPage({
  displayName = 'Sonarahh',
  onNavigate,
  progressMap,
  mockAttempts,
  studySessions = [],
  dailyTargetQuestions = 60,
  dailyTargetMinutes = 180,
  onStartFocusPractice,
  onOpenRevisionTab,
  onStartMockLength,
  onOpenSubject,
}: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [deadlineMs, setDeadlineMs] = useState<number>(() => readOrInitDeadline());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const parallaxX = useSpring(mx, { stiffness: 75, damping: 24 });
  const parallaxY = useSpring(my, { stiffness: 75, damping: 24 });

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.home-stagger', {
        y: 14,
        opacity: 0,
        duration: 0.55,
        stagger: 0.06,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const countdown = useMemo(() => {
    const remaining = Math.max(0, deadlineMs - nowMs);
    const totalSecs = Math.floor(remaining / 1000);
    const hours = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    const elapsedPct = Math.min(
      100,
      Math.max(0, Math.round(((FORTY_EIGHT_HOURS_MS - remaining) / FORTY_EIGHT_HOURS_MS) * 100)),
    );
    return {
      hours: String(hours).padStart(2, '0'),
      mins: String(mins).padStart(2, '0'),
      secs: String(secs).padStart(2, '0'),
      elapsedPct,
    };
  }, [deadlineMs, nowMs]);

  const handleReset48h = () => {
    const fresh = Date.now() + FORTY_EIGHT_HOURS_MS;
    try {
      localStorage.setItem(DEADLINE_KEY, String(fresh));
    } catch {
      // ignore storage failure
    }
    setDeadlineMs(fresh);
    setNowMs(Date.now());
  };

  const missionData = useMemo(() => {
    const entries = Object.values(progressMap);
    const attemptedEntries = entries.filter((e) => e.attempts > 0);
    const dailyQuick = buildDailyQuickRevisionTest(progressMap);

    const nextUnsolved =
      PYQ_BANK.find((q) => !progressMap[q.id] || progressMap[q.id].attempts === 0) || PYQ_BANK[0];

    const wrongEntries = entries.filter((e) => e.lastWrong);
    const recentMistakeQs = wrongEntries
      .map((w) => PYQ_BANK.find((q) => q.id === w.questionId))
      .filter((q): q is (typeof PYQ_BANK)[number] => Boolean(q));

    const topicStats = Object.values(
      attemptedEntries.reduce<
        Record<string, { subject: SubjectName; topic: string; att: number; cor: number }>
      >((acc, e) => {
        const key = `${e.subject}::${e.topic}`;
        if (!acc[key]) acc[key] = { subject: e.subject, topic: e.topic, att: 0, cor: 0 };
        acc[key].att += e.attempts;
        acc[key].cor += e.correctCount;
        return acc;
      }, {}),
    )
      .map((v) => ({ ...v, acc: Math.round((v.cor / v.att) * 100) }))
      .filter((t) => t.acc < 75)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 3);

    const latestMock = mockAttempts[0] || null;
    const bookmarkedCount = entries.filter((e) => e.bookmarked).length;
    const solvedCount = attemptedEntries.length;
    const revisionPct = Math.min(100, Math.round((solvedCount / Math.max(1, PYQ_BANK.length)) * 100));
    const targetPct = Math.min(
      100,
      Math.round((solvedCount / Math.max(1, dailyTargetQuestions)) * 100),
    );

    const todayKey = new Date().toISOString().slice(0, 10);
    const todayMinutes = studySessions
      .filter((s) => s.dateKey === todayKey)
      .reduce((acc, s) => acc + s.minutes, 0);

    // Combined 48-hour mission completion: 65% core PYQ revision + 35% mock benchmark coverage
    const mockCredit = Math.min(35, mockAttempts.length * 18);
    const pyqCredit = Math.round((revisionPct / 100) * 65);
    const missionProgressPct = Math.min(100, mockCredit + pyqCredit);

    return {
      dailyQuick,
      nextUnsolved,
      recentMistakeQs,
      wrongCount: wrongEntries.length,
      weakTopics: topicStats,
      latestMock,
      bookmarkedCount,
      solvedCount,
      revisionPct,
      targetPct,
      todayMinutes,
      missionProgressPct,
    };
  }, [progressMap, mockAttempts, studySessions, dailyTargetQuestions]);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (document.documentElement.classList.contains('reduce-motion')) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    mx.set(nx * 14);
    my.set(ny * 10);
  };

  return (
    <div ref={rootRef} className="space-y-10 pb-12">
      {/* HERO: Greeting for Sonarahh + Large 48-Hour Countdown & Mission Progress */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden rounded-[24px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 sm:px-10 py-9 sm:py-11 shadow-[var(--shadow-luxury)]"
      >
        {/* Whisper-soft luxury hotel champagne lighting behind hero */}
        <motion.div
          aria-hidden="true"
          style={{ x: parallaxX, y: parallaxY }}
          className="pointer-events-none absolute -top-32 -right-24 w-[520px] h-[520px] rounded-full opacity-90 blur-[110px] ocean-sunlight-glow"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-36 -left-24 w-[440px] h-[440px] rounded-full opacity-75 blur-[120px] ocean-sunlight-glow-secondary"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <div className="home-stagger flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--text-muted)]">
                Welcome,
              </span>
              <span className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[var(--accent-gold-text)]">
                {displayName}
              </span>
              <span className="text-xs font-medium tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                · Last 48 Hours Mission
              </span>
            </div>

            <h1 className="home-stagger font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-[var(--text-primary)]">
              Maximize Every Final Hour.
            </h1>

            <p className="home-stagger text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              An intelligent high-yield SSC CHSL revision system built strictly on official syllabus,
              publicly available PYQ patterns, and original AI-guided practice.
            </p>

            <div className="home-stagger flex flex-wrap items-center gap-3 pt-1">
              <MagneticButton
                onClick={() =>
                  onStartFocusPractice({
                    subject: 'All',
                    topic: '',
                    mostImportantOnly: true,
                  })
                }
                className="px-6 py-3 rounded-full ocean-btn-gold text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                Start High-Yield Sprint
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.35} />
              </MagneticButton>
              <button
                type="button"
                onClick={() => onNavigate('tutor')}
                className="px-5 py-3 rounded-full ocean-btn-outline text-sm font-medium whitespace-nowrap"
              >
                Open AI Coach
              </button>
            </div>
          </div>

          {/* Large 48-Hour Countdown Timer + Mission Progress */}
          <div className="lg:col-span-5 ocean-card-luxury rounded-[24px] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-medium tracking-[0.06em] uppercase text-[var(--accent-gold-text)]">
                48-Hour Mission Clock
              </span>
              <button
                type="button"
                onClick={handleReset48h}
                className="font-mono text-[var(--text-caption)] hover:text-[var(--accent-gold-text)] transition-colors duration-400"
              >
                Reset 48h
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3.5 text-center">
              <div className="ocean-countdown-card py-4 px-2">
                <div className="text-3xl sm:text-4xl font-mono font-semibold tabular-nums text-[var(--accent-gold)]">
                  {countdown.hours}
                </div>
                <div className="text-[11px] font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] mt-1.5">
                  Hours
                </div>
              </div>
              <div className="ocean-countdown-card py-4 px-2">
                <div className="text-3xl sm:text-4xl font-mono font-semibold tabular-nums text-[var(--accent-gold)]">
                  {countdown.mins}
                </div>
                <div className="text-[11px] font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] mt-1.5">
                  Minutes
                </div>
              </div>
              <div className="ocean-countdown-card py-4 px-2">
                <div className="text-3xl sm:text-4xl font-mono font-semibold tabular-nums text-[var(--accent-gold)]">
                  {countdown.secs}
                </div>
                <div className="text-[11px] font-medium tracking-[0.06em] uppercase text-[var(--text-secondary)] mt-1.5">
                  Seconds
                </div>
              </div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--text-primary)]">Mission Progress</span>
                <span className="font-mono font-semibold text-[var(--accent-gold-text)] tabular-nums">
                  {missionData.missionProgressPct}% Complete
                </span>
              </div>
              <div className="w-full h-2 ocean-progress-track">
                <div
                  className="h-full ocean-progress-fill"
                  style={{ width: `${missionData.missionProgressPct}%` }}
                />
              </div>
              <div className="text-[11px] text-[var(--text-caption)] font-mono">
                {missionData.solvedCount}/{PYQ_BANK.length} core concepts · {mockAttempts.length} CBT
                mocks logged
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE 48-HOUR MISSION GRID */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            48-Hour Priority Control
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            High-value revision only
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* 1. Today's Target */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>01 · Today&apos;s Target</span>
                <CheckCircle2 className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {missionData.solvedCount} / {dailyTargetQuestions} Qs
                </h3>
                <span className="text-xs font-mono text-[var(--accent-gold-text)] tabular-nums">
                  {missionData.targetPct}%
                </span>
              </div>
              <div className="w-full h-1.5 ocean-progress-track">
                <div
                  className="h-full ocean-progress-fill"
                  style={{ width: `${missionData.targetPct}%` }}
                />
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Study volume today: {missionData.todayMinutes} / {dailyTargetMinutes} min target
              </p>
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">Daily Sprint</span>
              <button
                type="button"
                onClick={() =>
                  onStartFocusPractice({
                    subject: 'All',
                    topic: '',
                    mostImportantOnly: true,
                  })
                }
                className="px-4 py-2 text-xs rounded-full ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Hit Target <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.35} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 2. Quick Resume */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>02 · Quick Resume</span>
                <Play className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {missionData.nextUnsolved.subject}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                {missionData.nextUnsolved.topic} — {missionData.nextUnsolved.question}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">
                Repeated {missionData.nextUnsolved.repeatFrequency}×
              </span>
              <button
                type="button"
                onClick={() =>
                  onStartFocusPractice({
                    subject: missionData.nextUnsolved.subject,
                    topic: '',
                    questionId: missionData.nextUnsolved.id,
                  })
                }
                className="px-4 py-2 text-xs rounded-full ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Resume Now <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.35} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 3. Weak Topics */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>03 · Weak Topics</span>
                <Target className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {missionData.weakTopics.length > 0 ? 'Priority Accuracy Fixes' : 'Watchlist Concepts'}
              </h3>
              {missionData.weakTopics.length > 0 ? (
                <div className="space-y-1.5 text-xs">
                  {missionData.weakTopics.map((wt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onStartFocusPractice({
                          subject: wt.subject,
                          topic: wt.topic.split(' ')[0],
                        })
                      }
                      className="w-full flex items-center justify-between py-1 border-b border-[var(--border-hairline)] last:border-b-0 text-left hover:text-[var(--accent-gold-text)] transition-colors duration-400"
                    >
                      <span className="truncate pr-2">{wt.topic}</span>
                      <span className="font-mono text-[var(--status-danger)] tabular-nums">{wt.acc}%</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Focus areas: {missionData.dailyQuick.focusTopics.slice(0, 3).join(' · ')}
                </p>
              )}
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">Targeted Repair</span>
              <button
                type="button"
                onClick={() => onOpenRevisionTab('weak-topics')}
                className="px-4 py-2 text-xs rounded-full ocean-btn-outline inline-flex items-center gap-1.5"
              >
                Drill Weak Topics
              </button>
            </div>
          </TiltGlassCard>

          {/* 4. Recent Mistakes */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>04 · Recent Mistakes</span>
                <AlertCircle className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {missionData.wrongCount} Mistakes Queued
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                {missionData.recentMistakeQs.length > 0
                  ? `Latest: ${missionData.recentMistakeQs[0].topic} (${missionData.recentMistakeQs[0].subject})`
                  : 'Zero active errors right now. Every wrong answer automatically queues here for re-testing.'}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">Zero-Repeat Rule</span>
              <button
                type="button"
                onClick={() => onOpenRevisionTab('wrong')}
                className="px-4 py-2 text-xs rounded-full ocean-btn-outline inline-flex items-center gap-1.5"
              >
                Fix Mistakes
              </button>
            </div>
          </TiltGlassCard>

          {/* 5. Today's Mock Test */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>05 · Today&apos;s Mock Test</span>
                <ClipboardCheck className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {missionData.latestMock
                  ? `Last: ${missionData.latestMock.score}/${missionData.latestMock.maxScore}`
                  : '25 · 50 · 100 Q SSC CBT'}
              </h3>
              <div className="flex flex-wrap gap-2 pt-1">
                {(
                  [
                    { id: 'mock_25_quick', label: '25 Qs' },
                    { id: 'mock_50_half', label: '50 Qs' },
                    { id: 'mock_100_full', label: '100 Qs' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      onStartMockLength ? onStartMockLength(m.id) : onNavigate('mocks')
                    }
                    className="px-3 py-1 text-xs font-mono rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent-gold)] text-[var(--text-primary)] transition-all duration-400"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">+2.0 / −0.5 CBT</span>
              <button
                type="button"
                onClick={() => onNavigate('mocks')}
                className="px-4 py-2 text-xs rounded-full ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Start Mock <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.35} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 6. Revision Progress */}
          <TiltGlassCard className="home-stagger p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>06 · Revision Progress</span>
                <BarChart3 className="w-4 h-4 ocean-icon-subtle" strokeWidth={1.35} />
              </div>
              <div className="flex items-baseline justify-between">
                <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                  {missionData.revisionPct}% Core Covered
                </h3>
                <span className="text-xs font-mono text-[var(--accent-gold-text)] tabular-nums">
                  {missionData.bookmarkedCount} saved
                </span>
              </div>
              <div className="w-full h-1.5 ocean-progress-track">
                <div
                  className="h-full ocean-progress-fill"
                  style={{ width: `${missionData.revisionPct}%` }}
                />
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Formulas, Grammar Rules, Reasoning Tricks &amp; GK One-Liners ready.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3.5 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-caption)]">7 Smart Decks</span>
              <button
                type="button"
                onClick={() => onOpenRevisionTab('bookmarked')}
                className="px-4 py-2 text-xs rounded-full ocean-btn-outline inline-flex items-center gap-1.5"
              >
                Smart Revision <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.35} />
              </button>
            </div>
          </TiltGlassCard>
        </div>
      </section>

      {/* Direct 4-Subject Entry Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            4 High-Value Subject Hubs
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs text-[var(--accent-gold-text)] hover:text-[var(--accent-gold-hover)] transition-colors duration-400"
          >
            Open Subjects Hub
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SUBJECTS.map((subj) => {
            const total = PYQ_BANK.filter((q) => q.subject === subj).length;
            const done = PYQ_BANK.filter(
              (q) => q.subject === subj && (progressMap[q.id]?.attempts ?? 0) > 0,
            ).length;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => (onOpenSubject ? onOpenSubject(subj) : onNavigate('subjects'))}
                className="group ocean-glass rounded-[24px] p-6 text-left space-y-2"
              >
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                  25 Qs · {done}/{total} Revised
                </div>
                <div className="text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-gold-text)] transition-colors duration-400">
                  {subj}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Trends · Patterns · Formulas · AI Quiz
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
