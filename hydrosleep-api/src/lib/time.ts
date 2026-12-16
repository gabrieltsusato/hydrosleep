import { DateTime, IANAZone } from 'luxon';

export const DAY_MS = 86_400_000;

/**
 * Aceita apenas nomes IANA (ex.: America/Sao_Paulo, UTC). Rejeita formatos como "UTC+3",
 * que o luxon aceita mas o PostgreSQL (AT TIME ZONE) interpretaria com sinal invertido.
 */
export function isValidTimezone(tz: string): boolean {
  return IANAZone.isValidZone(tz);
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
