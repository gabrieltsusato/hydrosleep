import { z } from 'zod';
import { isValidTimezone } from '../lib/time';

// Campos de perfil compartilhados entre cadastro (POST /auth/register) e PATCH /me.
export const nameField = z.string().trim().min(2).max(100);
export const weightField = z.number().min(20).max(400);
export const timezoneField = z.string().refine(isValidTimezone, 'Timezone IANA inválido');
export const sleepMinField = z.number().int().min(60).max(1440);
export const sleepMaxField = z.number().int().min(60).max(1440);

export const updateMeBodySchema = z
  .object({
    name: nameField.optional(),
    weightKg: weightField.optional(),
    timezone: timezoneField.optional(),
    sleepGoalMinMinutes: sleepMinField.optional(),
    /** null remove o limite máximo. */
    sleepGoalMaxMinutes: sleepMaxField.nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: 'Informe ao menos um campo para atualizar',
  })
  .refine(
    (v) =>
      v.sleepGoalMinMinutes === undefined ||
      v.sleepGoalMaxMinutes === undefined ||
      v.sleepGoalMaxMinutes === null ||
      v.sleepGoalMinMinutes < v.sleepGoalMaxMinutes,
    {
      message: 'sleepGoalMinMinutes deve ser menor que sleepGoalMaxMinutes',
      path: ['sleepGoalMinMinutes'],
    },
  );
