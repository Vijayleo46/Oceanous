import { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';

interface CountdownTimerProps {
  examDate: string;
}

export function CountdownTimer({ examDate }: CountdownTimerProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const targetMs = new Date(`${examDate}T09:00:00`).getTime();
  const diff = Math.max(0, targetMs - now);

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);

  return (
    <div className="ocean-glass rounded-[22px] p-6 flex flex-col justify-between gap-3">
      <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
        <span>Exam Countdown</span>
        <CalendarClock className="w-4 h-4 text-[var(--accent-gold)]" strokeWidth={1.5} />
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {[
          { label: 'DAYS', val: days },
          { label: 'HRS', val: hours },
          { label: 'MIN', val: mins },
          { label: 'SEC', val: secs },
        ].map((unit) => (
          <div
            key={unit.label}
            className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 px-1"
          >
            <div className="text-lg font-mono font-semibold tabular-nums text-[var(--accent-gold-text)]">
              {String(unit.val).padStart(2, '0')}
            </div>
            <div className="text-[9px] font-mono text-[var(--text-muted)] tracking-wider">
              {unit.label}
            </div>
          </div>
        ))}
      </div>
      <p className="text-xs text-[var(--text-muted)]">Target Tier-1 Date: {examDate}</p>
    </div>
  );
}
