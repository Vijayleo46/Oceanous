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
          <div className="w-full max-w-[36px] bg-[var(--progress-track)] rounded-t-xl h-24 flex items-end overflow-hidden">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: `${Math.max(8, pt.accuracy)}%` }}
              transition={{ duration: 0.65, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="w-full rounded-t-xl"
              style={{
                background:
                  pt.accuracy >= 70
                    ? 'linear-gradient(180deg, #D9C08A 0%, #C6A769 100%)'
                    : 'linear-gradient(180deg, #E7D8B5 0%, #D9C08A 100%)',
              }}
            />
          </div>
          <span className="text-[11px] font-mono text-[var(--text-caption)]">{pt.label}</span>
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
            <span className="text-[10px] font-mono text-[var(--text-caption)] tabular-nums">
              {d.minutes}m
            </span>
            <div className="w-full max-w-[28px] bg-[var(--progress-track)] rounded-t-lg h-20 flex items-end overflow-hidden">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(d.minutes > 0 ? 12 : 4, pct)}%` }}
                transition={{ duration: 0.6, delay: i * 0.04, ease: [0.22, 1, 0.36, 1] }}
                className="w-full rounded-t-lg"
                style={{
                  background:
                    d.minutes >= 60
                      ? 'linear-gradient(180deg, #C6A769 0%, #B8924E 100%)'
                      : d.minutes > 0
                        ? 'linear-gradient(180deg, #E7D8B5 0%, #D9C08A 100%)'
                        : 'transparent',
                }}
              />
            </div>
            <span className="text-[10px] font-mono text-[var(--text-caption)]">{d.label}</span>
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
            <span className="font-medium text-[var(--text-primary)]">{row.subject}</span>
            <span className="font-mono text-[var(--text-secondary)] tabular-nums">
              {row.accuracy === null ? '—' : `${row.accuracy.toFixed(0)}%`}
            </span>
          </div>
          <div className="w-full h-1.5 ocean-progress-track">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${row.accuracy ?? 0}%` }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="h-full rounded-full"
              style={{
                background:
                  row.accuracy === null
                    ? 'transparent'
                    : row.accuracy >= 75
                      ? 'linear-gradient(90deg, #E7D8B5 0%, #D9C08A 48%, #C6A769 100%)'
                      : row.accuracy >= 50
                        ? 'linear-gradient(90deg, #EFE5CE 0%, #D9C08A 100%)'
                        : '#B34D4D',
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
