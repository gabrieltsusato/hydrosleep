import { Flame, Trophy } from 'lucide-react';
import { pluralDays } from '../lib/format';

export function StreakStats({ current, best }: { current: number; best: number }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex items-center gap-3 rounded-2xl bg-surface2 px-3.5 py-3">
        <Flame
          size={22}
          aria-hidden
          className={current > 0 ? 'text-orange-400' : 'text-muted'}
        />
        <div>
          <p className="text-xs text-muted">Sequência atual</p>
          <p className="font-semibold tabular-nums">{pluralDays(current)}</p>
        </div>
      </div>
      <div className="flex items-center gap-3 rounded-2xl bg-surface2 px-3.5 py-3">
        <Trophy size={22} aria-hidden className="text-amber-400" />
        <div>
          <p className="text-xs text-muted">Recorde</p>
          <p className="font-semibold tabular-nums">{pluralDays(best)}</p>
        </div>
      </div>
    </div>
  );
}
