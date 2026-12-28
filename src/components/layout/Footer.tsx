import type { NavPage } from '../../types/navigation';

export function Footer({ onNavigate }: { onNavigate: (page: NavPage) => void }) {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-7 px-6 text-xs text-[var(--text-muted)]">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-medium text-[var(--text-secondary)]">
          OCEANOUS · Prepare Smarter. Perform Better.
        </span>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Subjects
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pyq')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Questions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Revision Mode
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mocks')}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            Mock Tests
          </button>
        </div>
        <span>Official SSC CHSL syllabus, publicly available PYQs &amp; original practice sets</span>
      </div>
    </footer>
  );
}
