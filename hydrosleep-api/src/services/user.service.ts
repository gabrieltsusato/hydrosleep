import { z } from 'zod';
import { AppError } from '../errors';
import { prisma } from '../lib/prisma';
import { updateMeBodySchema } from '../schemas/user.schema';
import { toPublicUser } from './auth.service';
import { lockUserStreak, recomputeStreaks } from './streak.service';

export type UpdateMeInput = z.infer<typeof updateMeBodySchema>;

const userNotFound = () => new AppError(401, 'UNAUTHORIZED', 'Usuário não encontrado');

export async function getMe(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw userNotFound();
  return toPublicUser(user);
}

export async function updateMe(userId: string, input: UpdateMeInput) {
  return prisma.$transaction(async (tx) => {
    await lockUserStreak(tx, userId);

    const current = await tx.user.findUnique({ where: { id: userId } });
    if (!current) throw userNotFound();

    const next = {
      name: input.name ?? current.name,
      weightKg: input.weightKg ?? current.weightKg,
      timezone: input.timezone ?? current.timezone,
      sleepGoalMinMinutes: input.sleepGoalMinMinutes ?? current.sleepGoalMinMinutes,
      // undefined = não alterar; null = remover o limite máximo.
      sleepGoalMaxMinutes:
        input.sleepGoalMaxMinutes !== undefined
          ? input.sleepGoalMaxMinutes
          : current.sleepGoalMaxMinutes,
    };

    if (next.sleepGoalMaxMinutes !== null && next.sleepGoalMinMinutes >= next.sleepGoalMaxMinutes) {
      throw new AppError(400, 'INVALID_SLEEP_GOAL', 'A meta mínima de sono deve ser menor que a máxima');
    }

    const updated = await tx.user.update({ where: { id: userId }, data: next });

    // Peso, fuso e metas de sono mudam o que conta como "dia válido": refaz os streaks.
    const goalsChanged =
      updated.weightKg !== current.weightKg ||
      updated.timezone !== current.timezone ||
      updated.sleepGoalMinMinutes !== current.sleepGoalMinMinutes ||
      updated.sleepGoalMaxMinutes !== current.sleepGoalMaxMinutes;
    if (goalsChanged) await recomputeStreaks(tx, updated);

    return toPublicUser(updated);
  });
}
