import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Calculator, FileText, Newspaper, Search } from 'lucide-react';
import type { PyqQuestion } from '../../data/questions';
import type { CurrentAffairsItem, FormulaCardItem } from '../../data/studyContent';
import { PAGE_TITLES, type NavPage } from '../../types/navigation';

interface CommandPaletteProps {
  open: boolean;
  query: string;
  onQueryChange: (val: string) => void;
  onClose: () => void;
  onNavigate: (page: NavPage) => void;
  results: {
    pyqs: PyqQuestion[];
    formulas: FormulaCardItem[];
    ca: CurrentAffairsItem[];
  };
}

const QUICK_ROUTES: NavPage[] = [
  'dashboard',
  'pyq',
  'mocks',
  'simulator',
  'tutor',
  'revision',
  'formulas',
  'current-affairs',
  'analytics',
  'profile',
  'settings',
  'admin',
];

export function CommandPalette({
  open,
  query,
  onQueryChange,
  onClose,
  onNavigate,
  results,
}: CommandPaletteProps) {
  const q = query.trim().toLowerCase();
  const matchingRoutes = QUICK_ROUTES.filter((r) =>
    PAGE_TITLES[r].toLowerCase().includes(q),
  ).slice(0, 5);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#111111]/35 dark:bg-black/75 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-[22px] overflow-hidden shadow-[var(--shadow-luxury-hover)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-5 py-3.5 border-b border-[var(--border-hairline)]">
              <Search className="w-4 h-4 text-[var(--accent-gold-text)]" strokeWidth={1.5} />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Jump to a page or search 2018–2025 PYQs, formulas, current affairs..."
                className="flex-1 bg-transparent text-sm focus:outline-none text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('search');
                }}
                className="text-xs text-[var(--accent-gold-text)] underline underline-offset-4 whitespace-nowrap"
              >
                Full Search
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3.5 space-y-4">
              {matchingRoutes.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[11px] font-mono text-[var(--accent-gold-text)] px-2">
                    Quick Navigation
                  </div>
                  {matchingRoutes.map((route) => (
                    <button
                      key={route}
                      type="button"
                      onClick={() => {
                        onClose();
                        onNavigate(route);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-card)] text-xs flex items-center justify-between gap-2"
                    >
                      <span>{PAGE_TITLES[route]}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" strokeWidth={1.5} />
                    </button>
                  ))}
                </div>
              )}

              {!q ? (
                <p className="text-xs text-[var(--text-muted)] px-2 py-2 text-center">
                  Type keywords like &quot;Sattriya&quot;, &quot;sec θ&quot;, or &quot;Article 17&quot;.
                </p>
              ) : (
                <>
                  {results.pyqs.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono text-[var(--accent-gold-text)] px-2">
                        PYQs
                      </div>
                      {results.pyqs.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate('pyq');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-card)] text-xs flex items-center gap-2"
                        >
                          <FileText className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                          <span className="truncate">{item.question}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.formulas.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono text-[var(--accent-gold-text)] px-2">
                        Formulas
                      </div>
                      {results.formulas.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate('formulas');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-card)] text-xs flex items-center gap-2"
                        >
                          <Calculator className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                          <span className="truncate">
                            {f.title} — {f.topic}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {results.ca.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-mono text-[var(--accent-gold-text)] px-2">
                        Current Affairs
                      </div>
                      {results.ca.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate('current-affairs');
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl hover:bg-[var(--bg-card)] text-xs flex items-center gap-2"
                        >
                          <Newspaper className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" strokeWidth={1.5} />
                          <span className="truncate">{c.title}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
