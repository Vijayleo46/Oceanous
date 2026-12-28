import { motion } from 'framer-motion';

export interface AccuracyChartPoint {
  label: string;
  accuracy: number;
  score?: number;
}

export function AccuracyTrajectoryChart({ points }: { points: AccuracyChartPoint[] }) {
  return (
    <div className="grid grid-cols-4 sm:grid-cols-8 gap-3 items-end h-36 pt-4">
      {points.map((pt, i) => (
        <div key={i} className="flex flex-col items-center gap-2 h-full justify-end">
          <span className="text-[11px] font-mono text-[var(--text-secondary)] tabular-nums">
            {pt.accuracy}%
          </span>
          <div className="w-full max-w-[36px] bg-[#ECE6DA] dark:bg-white/10 rounded-t-lg h-24 flex items-end overflow-hidden">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(8, pt.accuracy)}%` }}
              transition={{ duration: 0.55, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="w-full rounded-t-lg"
              style={{
                backgroundColor: pt.accuracy >= 70 ? '#1E8E5A' : '#C8A96A',
              }}
            />
          </div>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">{pt.label}</span>
        </div>
      ))}
    </div>
  );
}

export function DailyStudyBarChart({
  days,
}: {
  days: Array<{ label: string; minutes: number }>;
}) {
  const maxMin = Math.max(60, ...days.map((d) => d.minutes));
  return (
    <div className="grid grid-cols-7 gap-2.5 items-end h-32 pt-3">
      {days.map((d, i) => {
        const pct = Math.round((d.minutes / maxMin) * 100);
        return (
          <div key={d.label} className="flex flex-col items-center gap-1.5 h-full justify-end">
            <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
              {d.minutes}m
            </span>
            <div className="w-full max-w-[28px] bg-[#ECE6DA] dark:bg-white/10 rounded-t-md h-20 flex items-end overflow-hidden">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(d.minutes > 0 ? 12 : 4, pct)}%` }}
                transition={{ duration: 0.5, delay: i * 0.04 }}
                className="w-full rounded-t-md"
                style={{
                  backgroundColor:
                    d.minutes >= 60 ? '#1E8E5A' : d.minutes > 0 ? '#C8A96A' : 'transparent',
                }}
              />
            </div>
            <span className="text-[10px] font-mono text-[var(--text-muted)]">{d.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SubjectMasteryBars({
  rows,
}: {
  rows: Array<{ subject: string; accuracy: number | null; attempted: number }>;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {rows.map((row) => (
        <div key={row.subject} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">{row.subject}</span>
            <span className="font-mono text-[var(--text-secondary)] tabular-nums">
              {row.accuracy === null ? '—' : `${row.accuracy.toFixed(0)}%`}
            </span>
          </div>
          <div className="w-full h-1.5 bg-[#ECE6DA] dark:bg-white/10 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${row.accuracy ?? 0}%` }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="h-full"
              style={{
                backgroundColor:
                  row.accuracy === null
                    ? 'transparent'
                    : row.accuracy >= 75
                      ? '#1E8E5A'
                      : row.accuracy >= 50
                        ? '#C8A96A'
                        : '#D64545',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
