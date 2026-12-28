import { motion } from 'framer-motion';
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
  { id: 'pyq', label: 'Question Practice', icon: BookOpen },
  { id: 'revision', label: 'Revision Mode', icon: RotateCw },
  { id: 'mocks', label: 'Mock Tests', icon: ClipboardCheck },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tutor', label: 'AI Tutor', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings },
];

interface SidebarProps {
  activePage: NavPage;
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
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--border-hairline)] px-4 py-7 gap-6 bg-[var(--bg-canvas)]">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-[14px] ocean-input text-xs text-[var(--text-secondary)] hover:border-[var(--accent-gold)] transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Search className="w-3.5 h-3.5" strokeWidth={1.5} />
            Quick Search
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">⌘K</span>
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
                className={`relative w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'text-[#FFFFFF] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="oceanous-sidebar-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-[14px] bg-[var(--accent-gold)] -z-0 shadow-[0_6px_16px_-6px_rgba(200,169,106,0.65)]"
                  />
                )}
                <Icon className="w-4 h-4 shrink-0 relative z-10" strokeWidth={1.5} />
                <span className="truncate relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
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

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-[#111111]/40 backdrop-blur-sm flex">
          <motion.div
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="w-72 ocean-canvas border-r border-[var(--border-hairline)] p-5 flex flex-col gap-4 overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="font-display font-semibold tracking-[0.16em]">OCEANOUS</span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg text-[var(--text-secondary)]"
              >
                <X className="w-5 h-5" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-sm ${
                      isActive ? 'ocean-btn-gold-active' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </motion.div>
        </div>
      )}
    </>
  );
}
