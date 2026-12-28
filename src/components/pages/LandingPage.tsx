import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  Clock,
  Compass,
  Play,
  RotateCcw,
  Target,
  Zap,
} from 'lucide-react';
import { MagneticButton, TiltGlassCard } from '../MotionPrimitives';
import { buildDailyQuickRevisionTest, PYQ_BANK } from '../../data/questions';
import type {
  MockAttemptRecord,
  QuestionProgressRecord,
  SubjectName,
} from '../../lib/firebase';
import type { NavPage } from '../../types/navigation';
import type { HubTab } from './RevisionHubPage';

interface LandingPageProps {
  onNavigate: (page: NavPage) => void;
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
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

export function LandingPage({
  onNavigate,
  progressMap,
  mockAttempts,
  onStartFocusPractice,
  onOpenRevisionTab,
  onStartMockLength,
  onOpenSubject,
}: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const parallaxX = useSpring(mx, { stiffness: 75, damping: 24 });
  const parallaxY = useSpring(my, { stiffness: 75, damping: 24 });

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.home-stagger', {
        y: 16,
        opacity: 0,
        duration: 0.65,
        stagger: 0.07,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  const homeData = useMemo(() => {
    const entries = Object.values(progressMap);
    const dailyQuick = buildDailyQuickRevisionTest(progressMap);

    // Continue learning: next unsolved high-frequency PYQ or last subject practiced
    const attemptedEntries = entries.filter((e) => e.attempts > 0);
    const lastAttemptedQ = attemptedEntries[attemptedEntries.length - 1];
    const nextUnsolved =
      PYQ_BANK.find((q) => !progressMap[q.id] || progressMap[q.id].attempts === 0) || PYQ_BANK[0];

    // Last attempt: prioritize most recent mock test, else latest PYQ attempt
    const latestMock = mockAttempts[0] || null;
    const latestPyqObj = lastAttemptedQ
      ? PYQ_BANK.find((q) => q.id === lastAttemptedQ.questionId)
      : null;

    // Weak topics (< 75% accuracy)
    const topicPerf: Record<string, { subject: SubjectName; topic: string; acc: number }> = {};
    for (const e of attemptedEntries) {
      const key = `${e.subject}::${e.topic}`;
      if (!topicPerf[key]) {
        topicPerf[key] = { subject: e.subject, topic: e.topic, acc: 0 };
      }
    }
    const topicStats = Object.entries(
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
      .map(([, v]) => ({ ...v, acc: Math.round((v.cor / v.att) * 100) }))
      .filter((t) => t.acc < 75)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 3);

    // Bookmarks
    const bookmarkedQs = PYQ_BANK.filter((q) => progressMap[q.id]?.bookmarked);
    const wrongCount = entries.filter((e) => e.lastWrong).length;

    return {
      dailyQuick,
      lastAttemptedQ,
      nextUnsolved,
      latestMock,
      latestPyqObj,
      weakTopics: topicStats,
      bookmarkedQs,
      wrongCount,
      solvedCount: attemptedEntries.length,
    };
  }, [progressMap, mockAttempts]);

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
      {/* Compact Editorial Final Revision Header */}
      <section
        onMouseMove={handleHeroMouseMove}
        className="relative overflow-hidden rounded-[26px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 sm:px-10 py-9 sm:py-12 shadow-[var(--shadow-luxury)]"
      >
        <motion.div
          aria-hidden="true"
          style={{ x: parallaxX, y: parallaxY }}
          className="pointer-events-none absolute -top-28 -right-24 w-[420px] h-[420px] rounded-full opacity-70 blur-[90px] ocean-sunlight-glow"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-5">
            <p className="home-stagger text-xs font-medium tracking-[0.2em] text-[var(--accent-gold-text)]">
              OCEANOUS · Final Revision Mode · SSC CHSL Tier-1
            </p>
            <h1 className="home-stagger font-display text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.06] text-[var(--text-primary)]">
              Prepare Smarter. Perform Better.
            </h1>
            <p className="home-stagger text-sm sm:text-base text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Rapid high-yield revision built on official SSC CHSL syllabus, publicly available
              previous-year questions, and original practice sets — with zero clutter.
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
                className="px-6 py-3 rounded-[18px] ocean-btn-gold text-sm inline-flex items-center gap-2 whitespace-nowrap"
              >
                Start Today&apos;s Revision
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.5} />
              </MagneticButton>
              <button
                type="button"
                onClick={() => onNavigate('subjects')}
                className="px-5 py-3 rounded-[18px] ocean-btn-outline text-sm font-medium whitespace-nowrap"
              >
                Open 4 Subjects
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 flex items-stretch">
            <figure className="w-full overflow-hidden rounded-[20px] border border-[var(--border-hairline)] bg-[var(--bg-card)] aspect-[16/10] lg:aspect-auto">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_oxford_architecture_1798454459861.jpg"
                  alt="Sunlit limestone academic reading hall"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-[linear-gradient(135deg,#FAF9F6_0%,#E8D8B5_100%)] flex flex-col items-center justify-center p-6">
                  <Compass className="w-8 h-8 text-[#C8A96A] mb-2" strokeWidth={1.25} />
                  <span className="font-display text-base text-[#111111]">Final Revision Hall</span>
                </div>
              )}
            </figure>
          </div>
        </div>
      </section>

      {/* ONLY THE 6 CORE HOME MODULES */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Final Revision Workspace
          </h2>
          <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
            {homeData.solvedCount} / {PYQ_BANK.length} core questions revised
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* 1. Today's Revision */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>01 · Today&apos;s Revision</span>
                <Zap className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                High-Yield Daily Deck
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {homeData.wrongCount > 0
                  ? `${homeData.wrongCount} missed questions + top recurring patterns queued for ${homeData.dailyQuick.dateLabel}.`
                  : `Focus areas: ${homeData.dailyQuick.focusTopics.slice(0, 3).join(' · ')}`}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">12 Core Qs · 8 min</span>
              <button
                type="button"
                onClick={() =>
                  onStartFocusPractice({
                    subject: 'All',
                    topic: '',
                    mostImportantOnly: true,
                  })
                }
                className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Revise Now <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 2. Continue Learning */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>02 · Continue Learning</span>
                <Play className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {homeData.nextUnsolved.subject}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                Next up: {homeData.nextUnsolved.topic} — {homeData.nextUnsolved.question}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {homeData.nextUnsolved.year} Pattern
              </span>
              <button
                type="button"
                onClick={() =>
                  onStartFocusPractice({
                    subject: homeData.nextUnsolved.subject,
                    topic: '',
                    questionId: homeData.nextUnsolved.id,
                  })
                }
                className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Resume <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 3. Last Attempt */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>03 · Last Attempt</span>
                <Clock className="w-4 h-4" strokeWidth={1.5} />
              </div>
              {homeData.latestMock ? (
                <>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] truncate">
                    {homeData.latestMock.testTitle}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] font-mono tabular-nums">
                    Score: {homeData.latestMock.score}/{homeData.latestMock.maxScore} · Accuracy:{' '}
                    {homeData.latestMock.accuracy}%
                  </p>
                </>
              ) : homeData.latestPyqObj ? (
                <>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                    {homeData.latestPyqObj.topic}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {homeData.latestPyqObj.subject} ·{' '}
                    {homeData.lastAttemptedQ?.lastWrong ? 'Needs Review' : 'Answered Correctly'}
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                    No Attempts Logged Yet
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Solve a single question or run a 25Q quick mock to record your baseline.
                  </p>
                </>
              )}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {homeData.latestMock ? homeData.latestMock.predictedRankBand : 'Instant Tracking'}
              </span>
              <button
                type="button"
                onClick={() =>
                  homeData.latestMock
                    ? onNavigate('mocks')
                    : onStartFocusPractice({
                        subject: homeData.latestPyqObj?.subject || 'All',
                        questionId: homeData.latestPyqObj?.id,
                      })
                }
                className="px-4 py-2 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
              >
                {homeData.latestMock ? 'View Mock' : 'Practice'}
              </button>
            </div>
          </TiltGlassCard>

          {/* 4. Weak Topics */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>04 · Weak Topics</span>
                <Target className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {homeData.weakTopics.length > 0 ? 'Priority Accuracy Fixes' : 'Focus Areas to Watch'}
              </h3>
              {homeData.weakTopics.length > 0 ? (
                <div className="space-y-1.5 text-xs">
                  {homeData.weakTopics.map((wt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onStartFocusPractice({
                          subject: wt.subject,
                          topic: wt.topic.split(' ')[0],
                        })
                      }
                      className="w-full flex items-center justify-between py-1 border-b border-[var(--border-hairline)] last:border-b-0 text-left hover:text-[var(--accent-gold-text)]"
                    >
                      <span className="truncate pr-2">{wt.topic}</span>
                      <span className="font-mono text-[#D64545] tabular-nums">{wt.acc}%</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  High-yield watchpoints: Algebraic Identities, Error Spotting, Number Series, Polity Articles.
                </p>
              )}
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                {homeData.wrongCount} wrong in queue
              </span>
              <button
                type="button"
                onClick={() => onOpenRevisionTab('wrong')}
                className="px-4 py-2 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
              >
                Fix Weak Areas
              </button>
            </div>
          </TiltGlassCard>

          {/* 5. Quick Mock */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>05 · Quick Mock</span>
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                25 · 50 · 100 Q SSC Mocks
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Timed SSC interface with +2.0 / −0.5 negative marking and instant auto analysis.
              </p>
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
                    className="px-3 py-1 text-xs font-mono rounded-lg border border-[var(--border-hairline)] hover:border-[var(--accent-gold)] text-[var(--text-primary)] transition-colors"
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Official +2 / −0.5</span>
              <button
                type="button"
                onClick={() => onNavigate('mocks')}
                className="px-4 py-2 text-xs rounded-lg ocean-btn-gold inline-flex items-center gap-1.5"
              >
                Open Mock Suite <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
          </TiltGlassCard>

          {/* 6. Bookmarks */}
          <TiltGlassCard className="home-stagger p-6 flex flex-col justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--accent-gold-text)]">
                <span>06 · Bookmarks</span>
                <Bookmark className="w-4 h-4" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-[var(--text-primary)]">
                {homeData.bookmarkedQs.length} Saved Questions
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {homeData.bookmarkedQs.length > 0
                  ? `Latest: ${homeData.bookmarkedQs[0].topic} (${homeData.bookmarkedQs[0].subject})`
                  : 'Bookmark tricky PYQs during practice to build your personal last-minute deck.'}
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)]">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">Instant Recall Deck</span>
              <button
                type="button"
                onClick={() => onOpenRevisionTab('bookmarked')}
                className="px-4 py-2 text-xs rounded-lg ocean-btn-outline inline-flex items-center gap-1.5"
              >
                Open Bookmarks
              </button>
            </div>
          </TiltGlassCard>
        </div>
      </section>

      {/* Direct 4-Subject Entry Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            4 Tier-1 Subjects
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="text-xs text-[var(--accent-gold-text)] underline underline-offset-4"
          >
            Open Full Subjects Hub
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
                className="ocean-glass rounded-[20px] p-5 text-left hover:border-[var(--accent-gold)] transition-all space-y-2"
              >
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                  25 Marks × 2 · {done}/{total} Revised
                </div>
                <div className="text-base font-semibold text-[var(--text-primary)]">{subj}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Concepts · Formulas · Tricks · Quiz
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
