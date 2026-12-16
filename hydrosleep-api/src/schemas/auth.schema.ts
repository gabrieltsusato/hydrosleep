import { z } from 'zod';
import { nameField, sleepMaxField, sleepMinField, timezoneField, weightField } from './user.schema';

export const registerBodySchema = z
  .object({
    name: nameField,
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(8).max(72), // 72 bytes = limite do bcrypt
    weightKg: weightField,
    timezone: timezoneField.default('America/Sao_Paulo'),
    sleepGoalMinMinutes: sleepMinField.default(420),
    /** Opcional: null (padrão) = sem limite máximo de sono. */
    sleepGoalMaxMinutes: sleepMaxField.nullable().default(null),
  })
  .refine((v) => v.sleepGoalMaxMinutes === null || v.sleepGoalMinMinutes < v.sleepGoalMaxMinutes, {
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
  sleepGoalMaxMinutes: z.number().nullable(),
  dailyWaterGoalMl: z.number(),
});

export const authResponseSchema = z.object({
  token: z.string(),
  user: publicUserSchema,
});
