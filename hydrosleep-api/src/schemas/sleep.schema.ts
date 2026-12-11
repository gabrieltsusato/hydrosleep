import { z } from 'zod';

export const finishSleepBodySchema = z
  .object({
    qualityScore: z.number().int().min(1).max(5).optional(),
  })
  .optional();

const sessionSchema = z.object({
  id: z.string().uuid(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED']),
  qualityScore: z.number().nullable(),
});

export const startSleepResponseSchema = z.object({ session: sessionSchema });

export const finishSleepResponseSchema = z.object({
  session: sessionSchema,
  durationMinutes: z.number(),
  metGoal: z.boolean(),
  streak: z.object({ current: z.number(), best: z.number() }),
});
