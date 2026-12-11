import { z } from 'zod';

export const listReportsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(52).default(12),
});

export const listReportsResponseSchema = z.object({
  reports: z.array(
    z.object({
      id: z.string().uuid(),
      weekStart: z.string(),
      weekEnd: z.string(),
      avgWaterMl: z.number(),
      avgSleepMinutes: z.number(),
      waterDiffPercent: z.number(),
      sleepDiffPercent: z.number(),
      createdAt: z.string(),
    }),
  ),
});
