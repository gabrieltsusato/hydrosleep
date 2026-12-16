import { z } from 'zod';

const streakPair = z.object({ current: z.number(), best: z.number() });

export const sleepSessionSummarySchema = z.object({
  sessionId: z.string().uuid(),
  startedAt: z.string(),
  endedAt: z.string(),
  durationMinutes: z.number(),
  qualityScore: z.number().nullable(),
  metGoal: z.boolean(),
});

export const todayDashboardResponseSchema = z.object({
  date: z.string(),
  timezone: z.string(),
  /** true quando uma sessão aberta há mais de 16h foi expirada nesta chamada. */
  hadExpiredSession: z.boolean(),
  water: z.object({
    consumedMl: z.number(),
    goalMl: z.number(),
    percentComplete: z.number(),
    goalReached: z.boolean(),
    todayLogs: z.array(
      z.object({
        id: z.string().uuid(),
        amountMl: z.number(),
        loggedAt: z.string(),
      }),
    ),
  }),
  sleep: z.object({
    status: z.enum(['SLEEPING', 'AWAKE']),
    goal: z.object({ minMinutes: z.number(), maxMinutes: z.number().nullable() }),
    inProgress: z
      .object({
        sessionId: z.string().uuid(),
        startedAt: z.string(),
        elapsedMinutes: z.number(),
      })
      .nullable(),
    lastSession: sleepSessionSummarySchema.nullable(),
    /** Últimos sonos concluídos (mais recente primeiro), para exclusão pelo usuário. */
    recentSessions: z.array(sleepSessionSummarySchema),
  }),
  streaks: z.object({ water: streakPair, sleep: streakPair }),
});
