import type { NavPage } from '../../types/navigation';

export function Footer({ onNavigate }: { onNavigate: (page: NavPage) => void }) {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-section)] py-8 px-6 text-xs text-[var(--text-caption)]">
      <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="font-medium text-[var(--text-secondary)] tracking-wide">
          OCEANOUS · Prepare Smarter. Perform Better.
        </span>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('subjects')}
            className="hover:text-[var(--accent-gold-text)] transition-colors duration-400"
          >
            Subjects
          </button>
          <button
            type="button"
            onClick={() => onNavigate('pyq')}
            className="hover:text-[var(--accent-gold-text)] transition-colors duration-400"
          >
            Questions
          </button>
          <button
            type="button"
            onClick={() => onNavigate('revision')}
            className="hover:text-[var(--accent-gold-text)] transition-colors duration-400"
          >
            Smart Revision
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mocks')}
            className="hover:text-[var(--accent-gold-text)] transition-colors duration-400"
          >
            Mock Tests
          </button>
        </div>
        <span>Official SSC CHSL syllabus, publicly available PYQs &amp; original practice sets</span>
      </div>
    </footer>
  );
}
