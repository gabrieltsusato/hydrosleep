import { Moon, PencilLine, Sunrise, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNow } from '../hooks/useNow';
import { formatClock, formatDuration, formatShortDate, formatTime } from '../lib/format';
import type { DashboardToday, LastSleepSession, ManualSleepInput, StreakPair } from '../lib/types';
import { ManualSleepForm } from './ManualSleepForm';
import { Spinner } from './Spinner';
import { StarRating } from './StarRating';
import { StreakStats } from './StreakStats';

interface Props {
  sleep: DashboardToday['sleep'];
  streak: StreakPair;
  busy: boolean;
  onStart: () => Promise<void>;
  onFinish: (qualityScore?: number) => Promise<void>;
  onManual: (input: ManualSleepInput) => Promise<string | null>;
  onDelete: (sessionId: string) => Promise<void>;
}

const goalLabel = (goal: DashboardToday['sleep']['goal']) =>
  goal.maxMinutes === null
    ? `Meta: ao menos ${formatDuration(goal.minMinutes)}`
    : `Meta ${formatDuration(goal.minMinutes)} – ${formatDuration(goal.maxMinutes)}`;

/** Botão de excluir com confirmação em dois toques (exclusão de sono é mais difícil de refazer). */
function DeleteSleepButton({
  session,
  busy,
  onDelete,
}: {
  session: LastSleepSession;
  busy: boolean;
  onDelete: (sessionId: string) => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setConfirming(false);
            void onDelete(session.sessionId);
          }}
          className="rounded-xl bg-rose-500/15 px-2.5 py-2 text-xs font-semibold text-rose-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          Excluir
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="rounded-xl px-2.5 py-2 text-xs font-medium text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
        >
          Cancelar
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => setConfirming(true)}
      aria-label={`Excluir sono de ${formatShortDate(session.startedAt)}, ${formatDuration(session.durationMinutes)}`}
      className="rounded-xl p-2 text-muted transition hover:bg-surface hover:text-rose-500 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-400"
    >
      <Trash2 size={18} aria-hidden />
    </button>
  );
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

export function SleepCard({ sleep, streak, busy, onStart, onFinish, onManual, onDelete }: Props) {
  const [quality, setQuality] = useState<number | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const sleeping = sleep.status === 'SLEEPING' && sleep.inProgress;
  const { lastSession } = sleep;
  const earlier = sleep.recentSessions.filter((r) => r.sessionId !== lastSession?.sessionId);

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
          <span className="text-xs text-muted">{goalLabel(sleep.goal)}</span>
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
                <div className="flex flex-col items-end gap-1.5 text-right">
                  <DeleteSleepButton session={lastSession} busy={busy} onDelete={onDelete} />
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

          {earlier.length > 0 && (
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold">Sonos anteriores</h3>
              <ul className="space-y-1.5">
                {earlier.map((r) => (
                  <li
                    key={r.sessionId}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-surface2 py-1.5 pl-4 pr-1.5"
                  >
                    <span className="text-sm">
                      <span className="font-semibold tabular-nums">{formatDuration(r.durationMinutes)}</span>
                      <span className="ml-2 text-muted tabular-nums">
                        {formatShortDate(r.endedAt)} · {formatTime(r.startedAt)} → {formatTime(r.endedAt)}
                      </span>
                    </span>
                    <DeleteSleepButton session={r} busy={busy} onDelete={onDelete} />
                  </li>
                ))}
              </ul>
            </div>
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

          {manualOpen ? (
            <ManualSleepForm
              busy={busy}
              onCancel={() => setManualOpen(false)}
              onSubmit={async (input) => {
                const message = await onManual(input);
                if (!message) setManualOpen(false);
                return message;
              }}
            />
          ) : (
            <button
              type="button"
              onClick={() => setManualOpen(true)}
              disabled={busy}
              className="btn h-12 w-full border border-line bg-surface2 text-sm text-fg hover:bg-surface"
            >
              <PencilLine size={18} aria-hidden />
              Registrar sono manualmente
            </button>
          )}
        </>
      )}

      <StreakStats current={streak.current} best={streak.best} />
    </section>
  );
}
