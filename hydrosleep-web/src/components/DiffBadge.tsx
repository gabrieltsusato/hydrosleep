import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { formatPercentDiff } from '../lib/format';

export function DiffBadge({ value }: { value: number }) {
  const base = 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums';

  if (value > 0) {
    return (
      <span className={`${base} bg-emerald-500/15 text-emerald-500`}>
        <TrendingUp size={14} aria-hidden />
        {formatPercentDiff(value)}
      </span>
    );
  }
  if (value < 0) {
    return (
      <span className={`${base} bg-rose-500/15 text-rose-500`}>
        <TrendingDown size={14} aria-hidden />
        {formatPercentDiff(value)}
      </span>
    );
  }
  return (
    <span className={`${base} bg-surface2 text-muted`}>
      <Minus size={14} aria-hidden />
      0%
    </span>
  );
}
