import { z } from 'zod';
import { MAX_MANUAL_SLEEP_MINUTES } from '../lib/goals';

const streakPair = z.object({ current: z.number(), best: z.number() });

export const finishSleepBodySchema = z
  .object({
    qualityScore: z.number().int().min(1).max(5).optional(),
  })
  .optional();

const isoDateTime = z
  .string()
  .datetime({ offset: true })
  .transform((s) => new Date(s));

export const manualSleepBodySchema = z
  .object({
    startedAt: isoDateTime,
    endedAt: isoDateTime,
    qualityScore: z.number().int().min(1).max(5).optional(),
  })
  .refine((v) => v.endedAt.getTime() > v.startedAt.getTime(), {
    message: 'endedAt deve ser posterior a startedAt',
    path: ['endedAt'],
  })
  .refine((v) => v.endedAt.getTime() - v.startedAt.getTime() <= MAX_MANUAL_SLEEP_MINUTES * 60_000, {
    message: 'A duração máxima de um sono manual é de 24 horas',
    path: ['endedAt'],
  });

export const sleepIdParamsSchema = z.object({ id: z.string().uuid() });

const sessionSchema = z.object({
  id: z.string().uuid(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'EXPIRED']),
  qualityScore: z.number().nullable(),
});

export const startSleepResponseSchema = z.object({
  session: sessionSchema,
  /** true quando uma sessão antiga (> 16h) foi descartada ao iniciar esta. */
  hadExpiredSession: z.boolean(),
});

export const finishSleepResponseSchema = z.object({
  session: sessionSchema,
  durationMinutes: z.number(),
  metGoal: z.boolean(),
  streak: streakPair,
});

export const manualSleepResponseSchema = finishSleepResponseSchema.extend({
  hadExpiredSession: z.boolean(),
});

export const deleteSleepResponseSchema = z.object({
  deletedId: z.string().uuid(),
  streak: streakPair,
});
