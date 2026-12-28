import { useEffect, useState } from 'react';
import { Award, RefreshCw, Trophy } from 'lucide-react';
import { fetchLeaderboard, type LeaderboardEntryRecord } from '../../lib/firebase';

interface LeaderboardProps {
  currentUserId?: string | null;
  localSummary?: {
    displayName: string;
    xp: number;
    accuracy: number;
    solvedCount: number;
    streakDays: number;
    rankTitle: string;
  };
  isAuthenticated: boolean;
}

export function Leaderboard({ currentUserId, localSummary, isAuthenticated }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntryRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const loadBoard = async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const list = await fetchLeaderboard();
      setEntries(list);
    } catch {
      // ignore if user not verified yet or offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBoard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const rows: LeaderboardEntryRecord[] =
    entries.length > 0
      ? entries
      : localSummary
        ? [
            {
              userId: currentUserId || 'you',
              displayName: localSummary.displayName,
              xp: localSummary.xp,
              accuracy: localSummary.accuracy,
              solvedCount: localSummary.solvedCount,
              streakDays: localSummary.streakDays,
              rankTitle: localSummary.rankTitle,
            },
          ]
        : [];

  return (
    <div className="ocean-glass rounded-[22px] p-6 sm:p-7 space-y-4">
      <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.5} />
          <div>
            <h2 className="text-base font-semibold font-sans">Scholar Leaderboard</h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Live verified standings ranked by XP and accuracy
            </p>
          </div>
        </div>
        {isAuthenticated && (
          <button
            type="button"
            onClick={() => void loadBoard()}
            className="text-xs text-[var(--accent-gold-text)] inline-flex items-center gap-1 hover:underline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
            Refresh
          </button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-[var(--text-secondary)] py-4">
          Complete PYQs or timed mocks to record your scholar standing on the leaderboard.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-3 font-medium">Rank</th>
                <th className="py-2.5 px-3 font-medium">Scholar</th>
                <th className="py-2.5 px-3 font-medium">Tier</th>
                <th className="py-2.5 px-3 font-medium text-right">Solved</th>
                <th className="py-2.5 px-3 font-medium text-right">Accuracy</th>
                <th className="py-2.5 pl-3 font-medium text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rows.map((row, index) => {
                const isMe = Boolean(currentUserId && row.userId === currentUserId);
                return (
                  <tr key={row.userId} className={isMe ? 'bg-[var(--accent-gold-soft)]' : ''}>
                    <td className="py-3 pr-3 font-mono font-semibold tabular-nums">
                      {index === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[var(--accent-gold-text)]">
                          <Award className="w-3.5 h-3.5" strokeWidth={1.5} /> #1
                        </span>
                      ) : (
                        `#${index + 1}`
                      )}
                    </td>
                    <td className="py-3 px-3 font-medium">
                      {row.displayName} {isMe ? '(You)' : ''}
                    </td>
                    <td className="py-3 px-3 text-[var(--text-secondary)]">{row.rankTitle}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      {row.solvedCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1E8E5A]">
                      {row.accuracy}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-[var(--accent-gold-text)]">
                      {row.xp}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
