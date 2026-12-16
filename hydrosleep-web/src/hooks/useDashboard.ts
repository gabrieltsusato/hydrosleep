import { isAxiosError } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dashboardApi, sleepApi, waterApi } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import type { DashboardToday, ManualSleepInput } from '../lib/types';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Recalcula os campos derivados de consumo (percentual e meta batida). */
function withConsumed(d: DashboardToday, consumedMl: number): DashboardToday {
  const { goalMl } = d.water;
  return {
    ...d,
    water: {
      ...d.water,
      consumedMl,
      percentComplete: goalMl > 0 ? Math.min(100, round1((consumedMl / goalMl) * 100)) : 0,
      goalReached: consumedMl >= goalMl,
    },
  };
}

export function useDashboard() {
  const [data, setData] = useState<DashboardToday | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [sleepBusy, setSleepBusy] = useState(false);
  const [expiredNotice, setExpiredNotice] = useState(false);
  const pendingWater = useRef(0);
  const dataRef = useRef<DashboardToday | null>(null);
  dataRef.current = data;

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await dashboardApi.today();
      setData(res);
      if (res.hadExpiredSession) setExpiredNotice(true);
      setError(null);
    } catch (e) {
      if (!silent) setError(getErrorMessage(e));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    // Ao voltar para o app (PWA retomado / virada de dia), sincroniza em silêncio.
    const onVisible = () => {
      if (document.visibilityState === 'visible' && pendingWater.current === 0) void load(true);
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const addWater = useCallback(
    async (amountMl: number) => {
      setActionError(null);
      setData((d) => (d ? withConsumed(d, d.water.consumedMl + amountMl) : d)); // instantâneo
      pendingWater.current += 1;
      try {
        const res = await waterApi.quick(amountMl);
        pendingWater.current -= 1;
        const stillPending = pendingWater.current;
        setData((d) => {
          if (!d) return d;
          const logs = d.water.todayLogs.some((l) => l.id === res.log.id)
            ? d.water.todayLogs
            : [res.log, ...d.water.todayLogs].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt));
          let next: DashboardToday = { ...d, water: { ...d.water, todayLogs: logs } };
          // Só a última resposta em voo reconcilia os totais (evita "pulos" com toques rápidos)
          if (stillPending === 0) {
            next = {
              ...next,
              water: {
                ...next.water,
                consumedMl: res.totalTodayMl,
                goalMl: res.goalMl,
                percentComplete: res.percentComplete,
                goalReached: res.totalTodayMl >= res.goalMl,
              },
              streaks: { ...next.streaks, water: res.streak },
            };
          }
          return next;
        });
      } catch (e) {
        pendingWater.current -= 1;
        setActionError(getErrorMessage(e));
        if (pendingWater.current === 0) void load(true); // desfaz o otimismo
      }
    },
    [load],
  );

  const removeWater = useCallback(
    async (id: string) => {
      const log = dataRef.current?.water.todayLogs.find((l) => l.id === id);
      if (!log) return;
      setActionError(null);
      setData((d) => {
        if (!d) return d;
        const base = withConsumed(d, Math.max(0, d.water.consumedMl - log.amountMl));
        return {
          ...base,
          water: { ...base.water, todayLogs: d.water.todayLogs.filter((l) => l.id !== id) },
        };
      });
      pendingWater.current += 1;
      try {
        const res = await waterApi.remove(id);
        pendingWater.current -= 1;
        const stillPending = pendingWater.current;
        setData((d) => {
          if (!d) return d;
          let next = d;
          if (stillPending === 0) {
            next = {
              ...next,
              water: {
                ...next.water,
                consumedMl: res.totalTodayMl,
                goalMl: res.goalMl,
                percentComplete: res.percentComplete,
                goalReached: res.goalReached,
              },
              streaks: { ...next.streaks, water: res.streak },
            };
          }
          return next;
        });
      } catch (e) {
        pendingWater.current -= 1;
        setActionError(getErrorMessage(e));
        if (pendingWater.current === 0) void load(true); // restaura o registro
      }
    },
    [load],
  );

  const startSleep = useCallback(async () => {
    setSleepBusy(true);
    setActionError(null);
    try {
      const { session, hadExpiredSession } = await sleepApi.start();
      if (hadExpiredSession) setExpiredNotice(true);
      setData((d) =>
        d
          ? {
              ...d,
              sleep: {
                ...d.sleep,
                status: 'SLEEPING',
                inProgress: { sessionId: session.id, startedAt: session.startedAt, elapsedMinutes: 0 },
              },
            }
          : d,
      );
    } catch (e) {
      setActionError(getErrorMessage(e));
      if (isAxiosError(e) && e.response?.status === 409) await load(true);
    } finally {
      setSleepBusy(false);
    }
  }, [load]);

  const finishSleep = useCallback(
    async (qualityScore?: number) => {
      setSleepBusy(true);
      setActionError(null);
      try {
        const res = await sleepApi.finish(qualityScore);
        setData((d) =>
          d
            ? {
                ...d,
                sleep: {
                  ...d.sleep,
                  status: 'AWAKE',
                  inProgress: null,
                  lastSession: {
                    sessionId: res.session.id,
                    startedAt: res.session.startedAt,
                    endedAt: res.session.endedAt ?? new Date().toISOString(),
                    durationMinutes: res.durationMinutes,
                    qualityScore: res.session.qualityScore,
                    metGoal: res.metGoal,
                  },
                },
                streaks: { ...d.streaks, sleep: res.streak },
              }
            : d,
        );
        void load(true); // atualiza a lista de sonos recentes
      } catch (e) {
        setActionError(getErrorMessage(e));
        // 404: nada em andamento; 409: a sessão expirou (16h) ou já foi encerrada
        if (isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 409)) {
          await load(true);
        }
      } finally {
        setSleepBusy(false);
      }
    },
    [load],
  );

  /** Retorna null em caso de sucesso, ou a mensagem de erro para o formulário exibir. */
  const addManualSleep = useCallback(
    async (input: ManualSleepInput): Promise<string | null> => {
      setSleepBusy(true);
      setActionError(null);
      try {
        const res = await sleepApi.manual(input);
        if (res.hadExpiredSession) setExpiredNotice(true);
        await load(true);
        return null;
      } catch (e) {
        return getErrorMessage(e);
      } finally {
        setSleepBusy(false);
      }
    },
    [load],
  );

  const removeSleep = useCallback(
    async (sessionId: string) => {
      setSleepBusy(true);
      setActionError(null);
      try {
        await sleepApi.remove(sessionId);
      } catch (e) {
        setActionError(getErrorMessage(e));
      } finally {
        await load(true);
        setSleepBusy(false);
      }
    },
    [load],
  );

  return {
    data,
    loading,
    error,
    actionError,
    clearActionError: () => setActionError(null),
    expiredNotice,
    dismissExpiredNotice: () => setExpiredNotice(false),
    sleepBusy,
    reload: () => load(false),
    addWater,
    removeWater,
    startSleep,
    finishSleep,
    addManualSleep,
    removeSleep,
  };
}
