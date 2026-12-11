import { z } from 'zod';

const streakPair = z.object({ current: z.number(), best: z.number() });

export const todayDashboardResponseSchema = z.object({
  date: z.string(),
  timezone: z.string(),
  water: z.object({
    consumedMl: z.number(),
    goalMl: z.number(),
    percentComplete: z.number(),
    goalReached: z.boolean(),
  }),
  sleep: z.object({
    status: z.enum(['SLEEPING', 'AWAKE']),
    goal: z.object({ minMinutes: z.number(), maxMinutes: z.number() }),
    inProgress: z
      .object({
        sessionId: z.string().uuid(),
        startedAt: z.string(),
        elapsedMinutes: z.number(),
      })
      .nullable(),
    lastSession: z
      .object({
        sessionId: z.string().uuid(),
        startedAt: z.string(),
        endedAt: z.string(),
        durationMinutes: z.number(),
        qualityScore: z.number().nullable(),
        metGoal: z.boolean(),
      })
      .nullable(),
  }),
  streaks: z.object({ water: streakPair, sleep: streakPair }),
});
