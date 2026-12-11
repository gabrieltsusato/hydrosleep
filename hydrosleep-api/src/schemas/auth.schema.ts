import { z } from 'zod';
import { isValidTimezone } from '../lib/time';

export const registerBodySchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72), // 72 bytes = limite do bcrypt
    weightKg: z.number().min(20).max(400),
    timezone: z
      .string()
      .default('America/Sao_Paulo')
      .refine(isValidTimezone, 'Timezone IANA inválido'),
    sleepGoalMinMinutes: z.number().int().min(60).max(1440).default(420),
    sleepGoalMaxMinutes: z.number().int().min(60).max(1440).default(540),
  })
  .refine((v) => v.sleepGoalMinMinutes < v.sleepGoalMaxMinutes, {
    message: 'sleepGoalMinMinutes deve ser menor que sleepGoalMaxMinutes',
    path: ['sleepGoalMinMinutes'],
  });

export const loginBodySchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const publicUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string(),
  weightKg: z.number(),
  timezone: z.string(),
  sleepGoalMinMinutes: z.number(),
  sleepGoalMaxMinutes: z.number(),
  dailyWaterGoalMl: z.number(),
});

export const authResponseSchema = z.object({
  token: z.string(),
  user: publicUserSchema,
});
