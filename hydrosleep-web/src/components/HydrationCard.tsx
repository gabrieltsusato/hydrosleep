import { CheckCircle2, Droplets, Plus, Undo2 } from 'lucide-react';
import { formatNumber, formatTime } from '../lib/format';
import type { DashboardToday, StreakPair } from '../lib/types';
import { CircularProgress } from './CircularProgress';
import { StreakStats } from './StreakStats';

const AMOUNTS = [250, 500, 750] as const;

interface Props {
  water: DashboardToday['water'];
  streak: StreakPair;
  onAdd: (amountMl: number) => void;
  onRemove: (id: string) => void;
}

export function HydrationCard({ water, streak, onAdd, onRemove }: Props) {
  return (
    <section className="card space-y-5" aria-labelledby="hydration-title">
      <header className="flex items-center justify-between">
        <h2 id="hydration-title" className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-sky-500/15 text-sky-400">
            <Droplets size={20} aria-hidden />
          </span>
          Hidratação
        </h2>
        {water.goalReached && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-500">
            <CheckCircle2 size={14} aria-hidden /> Meta batida
          </span>
        )}
      </header>

      <CircularProgress value={water.percentComplete} colorClass="stroke-sky-400">
        <span className="text-4xl font-bold tabular-nums">{formatNumber(water.consumedMl)}</span>
        <span className="text-sm text-muted">de {formatNumber(water.goalMl)} ml</span>
        <span className="mt-1 text-xs font-semibold text-sky-400">
          {Math.round(water.percentComplete)}%
        </span>
      </CircularProgress>

      <div className="grid grid-cols-3 gap-2.5">
        {AMOUNTS.map((ml) => (
          <button
            key={ml}
            type="button"
            onClick={() => onAdd(ml)}
            className="btn h-14 flex-col gap-0 bg-sky-500 text-white hover:bg-sky-400 sm:flex-row sm:gap-1"
            aria-label={`Adicionar ${ml} mililitros`}
          >
            <span className="flex items-center gap-0.5 text-base">
              <Plus size={16} aria-hidden />
              {ml}
            </span>
            <span className="text-[11px] font-medium opacity-80 sm:text-sm">ml</span>
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">Registros de hoje</h3>
        {water.todayLogs.length === 0 ? (
          <p className="rounded-2xl bg-surface2 px-4 py-3 text-sm text-muted">
            Toque em um dos botões acima para registrar o primeiro copo do dia.
          </p>
        ) : (
          <ul className="max-h-52 space-y-1.5 overflow-y-auto pr-0.5">
            {water.todayLogs.map((log) => (
              <li
                key={log.id}
                className="flex items-center justify-between rounded-2xl bg-surface2 py-1.5 pl-4 pr-1.5"
              >
                <span className="text-sm">
                  <span className="font-semibold tabular-nums">{formatNumber(log.amountMl)} ml</span>
                  <span className="ml-2 text-muted tabular-nums">{formatTime(log.loggedAt)}</span>
                </span>
                <button
                  type="button"
                  onClick={() => onRemove(log.id)}
                  aria-label={`Desfazer ${log.amountMl} mililitros registrados às ${formatTime(log.loggedAt)}`}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-muted transition hover:bg-surface hover:text-rose-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
                >
                  <Undo2 size={16} aria-hidden />
                  Desfazer
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <StreakStats current={streak.current} best={streak.best} />
    </section>
  );
}
