import { isAxiosError } from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { dashboardApi, sleepApi, waterApi } from '../lib/api';
import { getErrorMessage } from '../lib/errors';
import type { DashboardToday } from '../lib/types';

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Atualização otimista: soma a quantidade localmente antes da resposta do servidor. */
function applyWater(d: DashboardToday, amountMl: number): DashboardToday {
  const consumedMl = d.water.consumedMl + amountMl;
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
  const pendingWater = useRef(0);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      setData(await dashboardApi.today());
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
      setData((d) => (d ? applyWater(d, amountMl) : d)); // instantâneo
      pendingWater.current += 1;
      try {
        const res = await waterApi.quick(amountMl);
        pendingWater.current -= 1;
        const stillPending = pendingWater.current;
        setData((d) => {
          if (!d) return d;
          let next = d;
          // Só a última resposta em voo reconcilia os totais (evita "pulos" com toques rápidos)
          if (stillPending === 0) {
            next = {
              ...next,
              water: {
                consumedMl: res.totalTodayMl,
                goalMl: res.goalMl,
                percentComplete: res.percentComplete,
                goalReached: res.totalTodayMl >= res.goalMl,
              },
            };
          }
          // O streak só é confiável quando a meta acabou de ser batida
          if (res.goalReachedNow) {
            next = { ...next, streaks: { ...next.streaks, water: res.streak } };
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

  const startSleep = useCallback(async () => {
    setSleepBusy(true);
    setActionError(null);
    try {
      const { session } = await sleepApi.start();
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
                // O streak só é confiável quando a meta foi batida
                streaks: { ...d.streaks, sleep: res.metGoal ? res.streak : d.streaks.sleep },
              }
            : d,
        );
      } catch (e) {
        setActionError(getErrorMessage(e));
        if (isAxiosError(e) && e.response?.status === 404) await load(true);
      } finally {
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
    sleepBusy,
    reload: () => load(false),
    addWater,
    startSleep,
    finishSleep,
  };
}
