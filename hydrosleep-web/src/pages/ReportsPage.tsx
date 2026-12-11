import { AlertCircle, CalendarDays, Droplets, Moon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DiffBadge } from '../components/DiffBadge';
import { FullSpinner } from '../components/Spinner';
import { reportsApi } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import { formatDuration, formatMl, formatWeekRange } from '../lib/format';
import type { WeeklyReport } from '../lib/types';

const LIMIT = 12;

export default function ReportsPage() {
  const [reports, setReports] = useState<WeeklyReport[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setReports(await reportsApi.weekly(LIMIT));
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div className="card mt-10 space-y-4 text-center">
        <AlertCircle className="mx-auto text-rose-500" size={36} aria-hidden />
        <p className="text-sm text-muted">{error}</p>
        <button type="button" onClick={load} className="btn bg-sky-500 px-5 py-2.5 text-white">
          Tentar novamente
        </button>
      </div>
    );
  }
  if (!reports) return <FullSpinner />;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Relatórios semanais</h1>
        <p className="text-sm text-muted">Gerados todo domingo às 23:55, comparando com a semana anterior.</p>
      </div>

      {reports.length === 0 ? (
        <div className="card space-y-2 py-10 text-center">
          <CalendarDays className="mx-auto text-muted" size={36} aria-hidden />
          <p className="font-semibold">Nenhum relatório ainda</p>
          <p className="text-sm text-muted">
            Seu primeiro resumo semanal aparecerá no próximo domingo à noite.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reports.map((r, i) => {
            // Sem semana anterior para comparar: o relatório mais antigo da lista completa
            const isFirstEver = reports.length < LIMIT && i === reports.length - 1;
            return (
              <li key={r.id} className="card space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <CalendarDays size={18} className="text-muted" aria-hidden />
                  {formatWeekRange(r.weekStart, r.weekEnd)}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl bg-surface2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <Droplets size={16} className="text-sky-400" aria-hidden />
                        Água (média/dia)
                      </span>
                      {isFirstEver ? <FirstWeek /> : <DiffBadge value={r.waterDiffPercent} />}
                    </div>
                    <p className="mt-2 text-2xl font-bold tabular-nums">{formatMl(r.avgWaterMl)}</p>
                  </div>

                  <div className="rounded-2xl bg-surface2 p-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs text-muted">
                        <Moon size={16} className="text-indigo-400" aria-hidden />
                        Sono (média/dia)
                      </span>
                      {isFirstEver ? <FirstWeek /> : <DiffBadge value={r.sleepDiffPercent} />}
                    </div>
                    <p className="mt-2 text-2xl font-bold tabular-nums">
                      {r.avgSleepMinutes > 0 ? formatDuration(r.avgSleepMinutes) : '—'}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function FirstWeek() {
  return (
    <span className="rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-muted">
      1ª semana
    </span>
  );
}
