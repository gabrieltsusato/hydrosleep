import { useState, type FormEvent } from 'react';
import { formatDuration, toDateTimeLocal } from '../lib/format';
import type { ManualSleepInput } from '../lib/types';
import { Spinner } from './Spinner';
import { StarRating } from './StarRating';

const MAX_MINUTES = 24 * 60;
const FUTURE_TOLERANCE_MS = 5 * 60_000;

interface Props {
  busy: boolean;
  /** Retorna null em caso de sucesso, ou a mensagem de erro a exibir. */
  onSubmit: (input: ManualSleepInput) => Promise<string | null>;
  onCancel: () => void;
}

export function ManualSleepForm({ busy, onSubmit, onCancel }: Props) {
  const [start, setStart] = useState(() => {
    const d = new Date();
    d.setHours(d.getHours() - 8);
    return toDateTimeLocal(d);
  });
  const [end, setEnd] = useState(() => toDateTimeLocal(new Date()));
  const [quality, setQuality] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  const minutes = Number.isNaN(startMs) || Number.isNaN(endMs) ? null : Math.round((endMs - startMs) / 60_000);

  const validate = (): string | null => {
    if (minutes === null) return 'Informe o horário em que dormiu e em que acordou.';
    if (minutes <= 0) return 'O horário de acordar precisa ser depois do horário em que dormiu.';
    if (minutes > MAX_MINUTES) return 'Um registro de sono pode ter no máximo 24 horas.';
    if (endMs > Date.now() + FUTURE_TOLERANCE_MS) return 'O horário de acordar não pode estar no futuro.';
    return null;
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const problem = validate();
    setError(problem);
    if (problem) return;
    const message = await onSubmit({
      startedAt: new Date(startMs).toISOString(),
      endedAt: new Date(endMs).toISOString(),
      ...(quality ? { qualityScore: quality } : {}),
    });
    if (message) setError(message);
  };

  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-line bg-surface2/60 p-4" noValidate>
      <div>
        <label htmlFor="manual-start" className="mb-1.5 block text-sm font-medium">
          Fui dormir às
        </label>
        <input
          id="manual-start"
          type="datetime-local"
          className="input"
          value={start}
          max={end || undefined}
          onChange={(e) => setStart(e.target.value)}
          required
        />
      </div>
      <div>
        <label htmlFor="manual-end" className="mb-1.5 block text-sm font-medium">
          Acordei às
        </label>
        <input
          id="manual-end"
          type="datetime-local"
          className="input"
          value={end}
          min={start || undefined}
          max={toDateTimeLocal(new Date())}
          onChange={(e) => setEnd(e.target.value)}
          required
        />
      </div>

      {minutes !== null && minutes > 0 && minutes <= MAX_MINUTES && (
        <p className="text-sm text-muted">
          Duração: <strong className="text-fg">{formatDuration(minutes)}</strong>
        </p>
      )}

      <div className="space-y-1">
        <p className="text-center text-sm text-muted">Como foi a noite? (opcional)</p>
        <StarRating value={quality} onChange={setQuality} disabled={busy} />
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-500">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onCancel} disabled={busy} className="btn h-12 bg-surface text-fg">
          Cancelar
        </button>
        <button type="submit" disabled={busy} className="btn h-12 bg-indigo-500 text-white hover:bg-indigo-400">
          {busy && <Spinner />}
          Salvar sono
        </button>
      </div>
    </form>
  );
}
