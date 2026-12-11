import { Moon, Sunrise } from 'lucide-react';
import { useState } from 'react';
import { useNow } from '../hooks/useNow';
import { formatClock, formatDuration, formatTime } from '../lib/format';
import type { DashboardToday, StreakPair } from '../lib/types';
import { Spinner } from './Spinner';
import { StarRating } from './StarRating';
import { StreakStats } from './StreakStats';

interface Props {
  sleep: DashboardToday['sleep'];
  streak: StreakPair;
  busy: boolean;
  onStart: () => Promise<void>;
  onFinish: (qualityScore?: number) => Promise<void>;
}

/** Cronômetro isolado: só ele re-renderiza a cada segundo. */
function SleepTimer({ startedAt, goalMinMinutes }: { startedAt: string; goalMinMinutes: number }) {
  const now = useNow(1000);
  const elapsedSec = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 1000));
  const elapsedMin = elapsedSec / 60;
  const pct = Math.min(100, (elapsedMin / goalMinMinutes) * 100);
  const remaining = Math.ceil(goalMinMinutes - elapsedMin);

  return (
    <div className="space-y-3 text-center">
      <p
        className="font-mono text-5xl font-bold tabular-nums tracking-tight"
        role="timer"
        aria-live="off"
      >
        {formatClock(elapsedSec)}
      </p>
      <p className="text-sm text-muted">Dormindo desde {formatTime(startedAt)}</p>
      <div className="space-y-1.5">
        <div className="h-2 overflow-hidden rounded-full bg-surface2">
          <div
            className="h-full rounded-full bg-indigo-400 transition-[width] duration-1000 ease-linear"
            style={{ width: `${pct}%` }}
          />
        </div>
        <p className="text-xs text-muted">
          {remaining > 0
            ? `Faltam ${formatDuration(remaining)} para a meta mínima`
            : 'Meta mínima de sono atingida'}
        </p>
      </div>
    </div>
  );
}

export function SleepCard({ sleep, streak, busy, onStart, onFinish }: Props) {
  const [quality, setQuality] = useState<number | null>(null);
  const sleeping = sleep.status === 'SLEEPING' && sleep.inProgress;
  const { lastSession } = sleep;

  const handleFinish = async () => {
    await onFinish(quality ?? undefined);
    setQuality(null);
  };

  return (
    <section className="card space-y-5" aria-labelledby="sleep-title">
      <header className="flex items-center justify-between">
        <h2 id="sleep-title" className="flex items-center gap-2 text-lg font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Moon size={20} aria-hidden />
          </span>
          Sono
        </h2>
        {sleeping ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-1 text-xs font-semibold text-indigo-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-indigo-400" />
            Dormindo
          </span>
        ) : (
          <span className="text-xs text-muted">
            Meta {formatDuration(sleep.goal.minMinutes)} – {formatDuration(sleep.goal.maxMinutes)}
          </span>
        )}
      </header>

      {sleeping && sleep.inProgress ? (
        <>
          <SleepTimer startedAt={sleep.inProgress.startedAt} goalMinMinutes={sleep.goal.minMinutes} />

          <div className="space-y-1">
            <p className="text-center text-sm text-muted">Como foi a noite? (opcional)</p>
            <StarRating value={quality} onChange={setQuality} disabled={busy} />
          </div>

          <button
            type="button"
            onClick={handleFinish}
            disabled={busy}
            className="btn h-16 w-full bg-amber-400 text-lg text-slate-900 hover:bg-amber-300"
          >
            {busy ? <Spinner /> : <Sunrise size={22} aria-hidden />}
            Acordei
          </button>
        </>
      ) : (
        <>
          {lastSession ? (
            <div className="rounded-2xl bg-surface2 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-muted">Último sono</p>
                  <p className="text-2xl font-bold tabular-nums">
                    {formatDuration(lastSession.durationMinutes)}
                  </p>
                  <p className="text-xs text-muted">
                    {formatTime(lastSession.startedAt)} → {formatTime(lastSession.endedAt)}
                  </p>
                </div>
                <div className="space-y-1.5 text-right">
                  <span
                    className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
                      lastSession.metGoal
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-amber-500/15 text-amber-500'
                    }`}
                  >
                    {lastSession.metGoal ? 'Dentro da meta' : 'Fora da meta'}
                  </span>
                  {lastSession.qualityScore && (
                    <p className="text-sm text-amber-400" aria-label={`Qualidade ${lastSession.qualityScore} de 5`}>
                      {'★'.repeat(lastSession.qualityScore)}
                      <span className="text-muted">{'★'.repeat(5 - lastSession.qualityScore)}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-2xl bg-surface2 p-4 text-center text-sm text-muted">
              Nenhum sono registrado ainda. Boa noite! 🌙
            </p>
          )}

          <button
            type="button"
            onClick={onStart}
            disabled={busy}
            className="btn h-16 w-full bg-indigo-500 text-lg text-white hover:bg-indigo-400"
          >
            {busy ? <Spinner /> : <Moon size={22} aria-hidden />}
            Fui Dormir
          </button>
        </>
      )}

      <StreakStats current={streak.current} best={streak.best} />
    </section>
  );
}
