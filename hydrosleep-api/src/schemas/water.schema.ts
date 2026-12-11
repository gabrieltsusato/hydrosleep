import { z } from 'zod';

export const quickWaterBodySchema = z.object({
  amountMl: z.number().int().min(1).max(2000),
});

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
  streak: z.object({ current: z.number(), best: z.number() }),
});
