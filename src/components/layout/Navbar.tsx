import { Menu, Moon, Search, Sun, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NavPage } from '../../types/navigation';

interface NavbarProps {
  activePage: NavPage;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onNavigate: (page: NavPage) => void;
  onOpenSearch: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  user?: User | null;
  displayName?: string;
  isAdmin?: boolean;
  notifications?: Array<{ id: string; title: string; detail: string; actionPage: NavPage }>;
}

export function Navbar({
  activePage,
  mobileMenuOpen,
  onToggleMobileMenu,
  onNavigate,
  onOpenSearch,
  theme,
  onToggleTheme,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-canvas)]/92 backdrop-blur-xl border-b border-[var(--border-hairline)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.5} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.5} />
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display text-lg sm:text-xl font-semibold tracking-[0.16em] text-[var(--text-primary)] whitespace-nowrap shrink-0"
          >
            OCEANOUS
          </button>
        </div>

        {/* Zone 2: Focused 5-Link Navigation (Zero unnecessary menus) */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-secondary)]">
          {(
            [
              { id: 'landing', label: 'Home' },
              { id: 'subjects', label: 'Subjects' },
              { id: 'pyq', label: 'Questions' },
              { id: 'revision', label: 'Revision Mode' },
              { id: 'mocks', label: 'Mock Test' },
            ] as const
          ).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 border-b ${
                activePage === link.id
                  ? 'text-[var(--text-primary)] border-[var(--accent-gold)]'
                  : 'border-transparent hover:text-[var(--text-primary)] hover:border-[var(--accent-gold-light)]'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Minimal Utilities + Primary Dashboard Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors"
          >
            <Search className="w-4 h-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Switch theme"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.5} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.5} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`px-4 py-2 text-xs font-medium rounded-[16px] whitespace-nowrap shrink-0 transition-colors ${
              activePage === 'dashboard' ? 'ocean-btn-gold-active' : 'ocean-btn-gold'
            }`}
          >
            Dashboard
          </button>
        </div>
      </div>
    </header>
  );
}
