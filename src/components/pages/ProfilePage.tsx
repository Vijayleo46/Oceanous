import { useMemo } from 'react';
import { Award, Clock, Flame, ShieldCheck, Trophy } from 'lucide-react';
import type {
  MockAttemptRecord,
  QuestionProgressRecord,
  StudySessionRecord,
  SubjectName,
  UserProfileRecord,
} from '../../lib/firebase';
import { PYQ_BANK } from '../../data/questions';
import { AnimatedCounter } from '../AnimatedCounter';

interface ProfilePageProps {
  profile: UserProfileRecord;
  progressMap: Record<string, QuestionProgressRecord>;
  mockAttempts: MockAttemptRecord[];
  studySessions: StudySessionRecord[];
}

const SUBJECTS: SubjectName[] = [
  'Quantitative Aptitude',
  'Reasoning',
  'English',
  'General Awareness',
];

export function ProfilePage({
  profile,
  progressMap,
  mockAttempts,
  studySessions,
}: ProfilePageProps) {
  const stats = useMemo(() => {
    const entries = Object.values(progressMap);
    const solved = entries.filter((e) => e.attempts > 0).length;
    const correct = entries.reduce((a, b) => a + b.correctCount, 0);
    const attempts = entries.reduce((a, b) => a + b.attempts, 0);
    const studyMinutes = studySessions.reduce((a, b) => a + b.minutes, 0);

    // XP Formula: 15 XP per solved Q + 100 XP per mock + 2 XP per study min
    const xp = solved * 15 + mockAttempts.length * 100 + studyMinutes * 2;
    const level = Math.floor(xp / 250) + 1;
    const nextLevelXp = level * 250;
    const levelProgress = Math.round(((xp % 250) / 250) * 100);

    const rankTitle =
      xp >= 2500
        ? 'Oceanous Grandmaster'
        : xp >= 1200
          ? 'Tier-1 Contender'
          : xp >= 500
            ? 'Pattern Tactician'
            : xp >= 150
              ? 'Dedicated Scholar'
              : 'Mission Aspirant';

    const badges = [
      {
        id: 'b_first_step',
        title: 'First Precision Strike',
        desc: 'Solve at least 5 PYQs',
        unlocked: solved >= 5,
      },
      {
        id: 'b_mock_veteran',
        title: 'CBT Contender',
        desc: 'Complete 1 timed mock or simulator',
        unlocked: mockAttempts.length >= 1,
      },
      {
        id: 'b_focus_hour',
        title: 'Deep Focus Hour',
        desc: 'Log 60+ minutes of focused study',
        unlocked: studyMinutes >= 60,
      },
      {
        id: 'b_accuracy_master',
        title: 'Sharp Shooter',
        desc: 'Maintain 80%+ overall accuracy (10+ attempts)',
        unlocked: attempts >= 10 && correct / Math.max(1, attempts) >= 0.8,
      },
    ];

    const subjectProgress = SUBJECTS.map((subj) => {
      const total = PYQ_BANK.filter((q) => q.subject === subj).length;
      const done = entries.filter((e) => e.subject === subj && e.attempts > 0).length;
      return {
        subject: subj,
        done,
        total,
        pct: Math.round((done / Math.max(1, total)) * 100),
      };
    });

    return {
      xp,
      level,
      nextLevelXp,
      levelProgress,
      rankTitle,
      solved,
      studyMinutes,
      badges,
      subjectProgress,
    };
  }, [progressMap, mockAttempts, studySessions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · Scholar Profile</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            {profile.displayName}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Rank: <span className="text-[var(--accent-gold-text)] font-medium">{stats.rankTitle}</span> · Level {stats.level}
          </p>
        </div>
      </div>

      {/* XP, Rank, Study Time, Solved */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="ocean-glass rounded-[22px] p-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Total XP</span>
            <Trophy className="w-4 h-4 text-[#C8A96A]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-semibold text-[var(--accent-gold-text)]">
            <AnimatedCounter value={stats.xp} suffix=" XP" />
          </div>
          <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--accent-gold)]" style={{ width: `${stats.levelProgress}%` }} />
          </div>
          <div className="text-[11px] text-[var(--text-muted)] font-mono">
            Level {stats.level} · {stats.nextLevelXp - stats.xp} XP to next rank
          </div>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Current Rank</span>
            <Award className="w-4 h-4 text-[#C8A96A]" strokeWidth={1.5} />
          </div>
          <div className="text-xl font-semibold mt-2">{stats.rankTitle}</div>
          <p className="text-xs text-[var(--text-muted)]">Target Exam · {profile.examDate}</p>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Total Study Time</span>
            <Clock className="w-4 h-4 text-[#1E8E5A]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-semibold">
            <AnimatedCounter value={stats.studyMinutes} suffix=" min" />
          </div>
          <p className="text-xs text-[var(--text-muted)]">{studySessions.length} logged sessions</p>
        </div>

        <div className="ocean-glass rounded-[22px] p-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Questions Mastered</span>
            <Flame className="w-4 h-4 text-[#C8A96A]" strokeWidth={1.5} />
          </div>
          <div className="text-3xl font-semibold text-[#1E8E5A]">
            <AnimatedCounter value={stats.solved} />
          </div>
          <p className="text-xs text-[var(--text-muted)]">{mockAttempts.length} mocks completed</p>
        </div>
      </div>

      {/* Achievements / Badges & Subject Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
          <h2 className="text-lg font-semibold">Achievements &amp; Badges</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {stats.badges.map((b) => (
              <div
                key={b.id}
                className={`p-4 rounded-[16px] border space-y-1.5 ${
                  b.unlocked
                    ? 'border-[var(--accent-gold)] bg-[var(--accent-gold-soft)]'
                    : 'border-[var(--border-hairline)] opacity-55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{b.title}</span>
                  <ShieldCheck
                    strokeWidth={1.5}
                    className={`w-4 h-4 ${b.unlocked ? 'text-[#1E8E5A]' : 'text-[var(--text-muted)]'}`}
                  />
                </div>
                <p className="text-xs text-[var(--text-secondary)]">{b.desc}</p>
                <div className="text-[11px] font-mono text-[var(--accent-gold-text)]">
                  {b.unlocked ? 'Unlocked' : 'Locked'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
          <h2 className="text-lg font-semibold">Syllabus Completion Progress</h2>
          <div className="space-y-4">
            {stats.subjectProgress.map((row) => (
              <div key={row.subject} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{row.subject}</span>
                  <span className="font-mono text-[var(--text-secondary)] tabular-nums">
                    {row.done} / {row.total} ({row.pct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent-gold)] transition-all duration-500"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
