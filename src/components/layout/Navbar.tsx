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
    <header className="sticky top-0 z-40 ocean-navbar backdrop-blur-2xl">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileMenu}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden p-2 -ml-1 sm:-ml-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition-colors duration-400"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" strokeWidth={1.35} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={1.35} />
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className="font-display text-base sm:text-xl font-semibold tracking-[0.14em] sm:tracking-[0.2em] text-[var(--text-primary)] hover:text-[var(--accent-gold-text)] transition-colors duration-400 whitespace-nowrap shrink-0"
          >
            OCEANOUS
          </button>
        </div>

        {/* Zone 2: Focused 5-Link Navigation (Zero unnecessary menus) */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--text-secondary)]">
          {(
            [
              { id: 'landing', label: 'Home' },
              { id: 'subjects', label: 'Subjects' },
              { id: 'pyq', label: 'Questions' },
              { id: 'revision', label: 'Smart Revision' },
              { id: 'mocks', label: 'Mock Test' },
            ] as const
          ).map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              className={`relative whitespace-nowrap shrink-0 py-1.5 transition-colors duration-400 ${
                activePage === link.id
                  ? 'text-[var(--text-primary)]'
                  : 'hover:text-[var(--text-primary)]'
              }`}
            >
              {link.label}
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-px h-[1.5px] rounded-full transition-all duration-400 ${
                  activePage === link.id
                    ? 'bg-[var(--accent-gold)] opacity-100 scale-x-100'
                    : 'bg-[var(--accent-gold-light)] opacity-0 scale-x-50'
                }`}
              />
            </button>
          ))}
        </nav>

        {/* Zone 3: Minimal Utilities + Primary Dashboard Action */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-section)] transition-all duration-400"
          >
            <Search className="w-4 h-4" strokeWidth={1.35} />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Switch theme"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-section)] transition-all duration-400"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4" strokeWidth={1.35} />
            ) : (
              <Moon className="w-4 h-4" strokeWidth={1.35} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`px-3 sm:px-5 py-1.5 sm:py-2 text-xs font-medium rounded-full whitespace-nowrap shrink-0 ${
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
