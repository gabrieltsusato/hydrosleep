import { z } from 'zod';

const streakPair = z.object({ current: z.number(), best: z.number() });

export const quickWaterBodySchema = z.object({
  amountMl: z.number().int().min(1).max(2000),
});

export const waterLogParamsSchema = z.object({ id: z.string().uuid() });

export const quickWaterResponseSchema = z.object({
  log: z.object({
    id: z.string().uuid(),
    amountMl: z.number(),
    loggedAt: z.string(),
  }),
  totalTodayMl: z.number(),
  goalMl: z.number(),
  percentComplete: z.number(),
  goalReachedNow: z.boolean(),
  streak: streakPair,
});

export const deleteWaterResponseSchema = z.object({
  deletedId: z.string().uuid(),
  totalTodayMl: z.number(),
  goalMl: z.number(),
  percentComplete: z.number(),
  goalReached: z.boolean(),
  streak: streakPair,
});
