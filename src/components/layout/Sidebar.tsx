import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Bot,
  ClipboardCheck,
  Home,
  Layers,
  LayoutDashboard,
  RotateCw,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { NavPage } from '../../types/navigation';

export const SIDEBAR_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'landing', label: 'Home', icon: Home },
  { id: 'subjects', label: 'Subjects', icon: Layers },
  { id: 'pyq', label: 'Questions', icon: BookOpen },
  { id: 'revision', label: 'Smart Revision', icon: RotateCw },
  { id: 'mocks', label: 'Mock Tests', icon: ClipboardCheck },
  { id: 'tutor', label: 'AI Coach', icon: Bot },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activePage: NavPage;
  showDesktop?: boolean;
  mobileMenuOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (page: NavPage) => void;
  onOpenSearch: () => void;
  user: User | null;
  displayName: string;
  syncingData: boolean;
}

export function Sidebar({
  activePage,
  showDesktop = true,
  mobileMenuOpen,
  onCloseMobile,
  onNavigate,
  onOpenSearch,
  user,
  displayName,
  syncingData,
}: SidebarProps) {
  return (
    <>
      {showDesktop && (
        <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--border-hairline)] px-4 py-7 gap-6 bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={onOpenSearch}
            className="group w-full flex items-center justify-between px-3.5 py-2.5 rounded-[16px] ocean-input text-xs text-[var(--text-secondary)] hover:border-[var(--accent-gold)]"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5 ocean-icon-subtle" strokeWidth={1.35} />
              Quick Search
            </span>
            <span className="font-mono text-[10px] text-[var(--text-caption)]">⌘K</span>
          </button>

          <nav className="space-y-1 flex-1">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-xs font-medium transition-colors duration-400 whitespace-nowrap ${
                    isActive
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-section)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="oceanous-sidebar-pill"
                      transition={{ type: 'spring', stiffness: 280, damping: 32 }}
                      className="absolute inset-0 rounded-[16px] bg-[var(--bg-section)] border border-[var(--accent-gold-light)] -z-0 shadow-[0_6px_20px_rgba(0,0,0,0.03)]"
                    />
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-2 bottom-2 w-[2px] rounded-full bg-[var(--accent-gold)] z-10"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 relative z-10 transition-colors duration-400 ${
                      isActive ? 'text-[var(--accent-gold)]' : 'ocean-icon-subtle'
                    }`}
                    strokeWidth={1.35}
                  />
                  <span className="truncate relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-caption)]">
            <div className="text-[var(--text-primary)] font-medium truncate">
              {user?.displayName || displayName}
            </div>
            <div className="truncate">
              {user?.emailVerified
                ? syncingData
                  ? 'Syncing...'
                  : 'Cloud sync active'
                : 'Saved locally'}
            </div>
          </div>
        </aside>
      )}

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="mobile-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onCloseMobile}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="fixed inset-0 z-50 lg:hidden bg-[#111111]/35 backdrop-blur-sm flex"
          >
            <motion.div
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-72 max-w-[85vw] bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] p-5 flex flex-col gap-5 overflow-y-auto shadow-[0_20px_60px_rgba(0,0,0,0.12)]"
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-semibold tracking-[0.2em] text-[var(--text-primary)]">
                  OCEANOUS
                </span>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-section)] transition-colors duration-400"
                >
                  <X className="w-5 h-5" strokeWidth={1.35} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenSearch();
                }}
                className="group w-full flex items-center justify-between px-3.5 py-2.5 rounded-[16px] ocean-input text-xs text-[var(--text-secondary)] hover:border-[var(--accent-gold)]"
              >
                <span className="inline-flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 ocean-icon-subtle" strokeWidth={1.35} />
                  Quick Search
                </span>
                <span className="font-mono text-[10px] text-[var(--text-caption)]">Search</span>
              </button>

              <nav className="space-y-1 flex-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onNavigate(item.id);
                        onCloseMobile();
                      }}
                      className={`group relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[16px] text-sm transition-all duration-400 ${
                        isActive
                          ? 'bg-[var(--bg-section)] border border-[var(--accent-gold-light)] text-[var(--text-primary)] font-semibold'
                          : 'border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-section)]'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors duration-400 ${
                          isActive ? 'text-[var(--accent-gold)]' : 'ocean-icon-subtle'
                        }`}
                        strokeWidth={1.35}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-caption)]">
                <div className="text-[var(--text-primary)] font-medium truncate">
                  {user?.displayName || displayName}
                </div>
                <div className="truncate">
                  {user?.emailVerified
                    ? syncingData
                      ? 'Syncing...'
                      : 'Cloud sync active'
                    : 'Saved locally'}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
