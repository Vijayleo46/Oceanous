import { motion } from 'framer-motion';
import { Bookmark, Star } from 'lucide-react';

interface BookmarkButtonProps {
  active: boolean;
  variant?: 'bookmark' | 'favourite';
  onClick: () => void;
  label?: string;
}

export function BookmarkButton({
  active,
  variant = 'bookmark',
  onClick,
  label,
}: BookmarkButtonProps) {
  const Icon = variant === 'favourite' ? Star : Bookmark;
  const ariaLabel =
    label ||
    (variant === 'favourite'
      ? active
        ? 'Remove from favourites'
        : 'Mark as favourite'
      : active
        ? 'Remove bookmark'
        : 'Bookmark question');

  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.92 }}
      className={`p-1.5 rounded-lg border transition-colors ${
        active
          ? 'border-[var(--accent-gold)] text-[var(--accent-gold-text)] bg-[var(--accent-gold-soft)]'
          : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
      }`}
    >
      <Icon className="w-3.5 h-3.5" fill={active ? 'currentColor' : 'none'} />
    </motion.button>
  );
}
