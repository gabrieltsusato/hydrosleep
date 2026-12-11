import { DateTime } from 'luxon';

export const DAY_MS = 86_400_000;

export function isValidTimezone(tz: string): boolean {
  return DateTime.now().setZone(tz).isValid;
}

/**
 * Converte o dia civil local em "meia-noite UTC" desse dia.
 * É o formato usado em UserStreak.lastWaterGoalDate / lastSleepGoalDate.
 */
export function toDayStamp(local: DateTime): Date {
  return new Date(Date.UTC(local.year, local.month - 1, local.day));
}

/** Limites [start, end) do dia civil de `instant` no fuso `tz`, já como instantes UTC. */
export function dayBounds(instant: Date, tz: string) {
  const startLocal = DateTime.fromJSDate(instant, { zone: tz }).startOf('day');
  const endLocal = startLocal.plus({ days: 1 }); // respeita horário de verão
  return {
    start: startLocal.toJSDate(),
    end: endLocal.toJSDate(),
    dayStamp: toDayStamp(startLocal),
  };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
