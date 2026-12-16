/** Meta diária de água: peso (kg) * 35 ml. */
export const dailyWaterGoalMl = (weightKg: number) => Math.round(weightKg * 35);

/** Sessão de sono aberta há mais que isso é descartada (status EXPIRED). */
export const SLEEP_SESSION_EXPIRY_HOURS = 16;
export const SLEEP_SESSION_EXPIRY_MS = SLEEP_SESSION_EXPIRY_HOURS * 3_600_000;

/** Duração máxima aceita em registro manual de sono. */
export const MAX_MANUAL_SLEEP_MINUTES = 24 * 60;

export interface SleepGoal {
  sleepGoalMinMinutes: number;
  sleepGoalMaxMinutes: number | null;
}

/**
 * Meta de sono batida quando duração >= mínimo E, se houver máximo, duração <= máximo.
 * `sleepGoalMaxMinutes = null` significa "sem limite superior".
 */
export function isSleepGoalMet(durationMinutes: number, goal: SleepGoal): boolean {
  if (durationMinutes < goal.sleepGoalMinMinutes) return false;
  return goal.sleepGoalMaxMinutes === null || durationMinutes <= goal.sleepGoalMaxMinutes;
}

export function sleepDurationMinutes(startedAt: Date, endedAt: Date): number {
  return Math.max(0, Math.round((endedAt.getTime() - startedAt.getTime()) / 60_000));
}
