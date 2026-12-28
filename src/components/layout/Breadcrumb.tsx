import { ChevronRight } from 'lucide-react';
import { PAGE_TITLES, ROUTE_PATHS, type NavPage } from '../../types/navigation';

interface BreadcrumbProps {
  activePage: NavPage;
  onNavigate: (page: NavPage) => void;
}

export function Breadcrumb({ activePage, onNavigate }: BreadcrumbProps) {
  if (activePage === 'landing') return null;

  return (
    <div className="mb-6 flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
      <div className="flex items-center gap-1.5 min-w-0">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
        >
          OCEANOUS
        </button>
        <ChevronRight className="w-3.5 h-3.5 shrink-0" />
        <span className="text-[var(--text-primary)] font-medium truncate">
          {PAGE_TITLES[activePage]}
        </span>
      </div>
      <span className="font-mono text-[11px] hidden sm:inline">
        {ROUTE_PATHS[activePage]}
      </span>
    </div>
  );
}
