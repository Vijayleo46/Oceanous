import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { FORMULA_CARDS, type FormulaCategory } from '../../data/studyContent';
import { FormulaCard } from '../ui/FormulaCard';

const CATEGORIES: Array<'All' | FormulaCategory> = [
  'All',
  'Maths Formulas',
  'English Grammar Rules',
  'Reasoning Shortcuts',
  'Static GK Notes',
];

export function FormulaLibraryPage() {
  const [category, setCategory] = useState<'All' | FormulaCategory>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return FORMULA_CARDS.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (
        term &&
        !c.title.toLowerCase().includes(term) &&
        !c.topic.toLowerCase().includes(term) &&
        !c.formula.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [category, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-mono text-[var(--accent-gold-text)]">OCEANOUS · Reference Vault</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
            Formula & Rules Library
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Maths identities, English grammar traps, Reasoning shortcuts, and General Awareness notes.
          </p>
        </div>
        <div className="text-xs font-mono text-[var(--text-secondary)] tabular-nums">
          {filtered.length} reference cards
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 ocean-glass rounded-lg w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'ocean-btn-gold-active'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search formula or rule..."
            className="w-full ocean-input rounded-lg pl-9 pr-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtered.map((card) => (
          <FormulaCard key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
