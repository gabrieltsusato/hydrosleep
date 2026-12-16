import type { Prisma } from '@prisma/client';
import { AppError } from '../errors';
import { dailyWaterGoalMl } from '../lib/goals';
import { prisma } from '../lib/prisma';
import { dayBounds, round1 } from '../lib/time';
import { effectiveStreak, lockUserStreak, recomputeStreaks } from './streak.service';

export async function sumWaterBetween(
  client: Prisma.TransactionClient | typeof prisma,
  userId: string,
  start: Date,
  end: Date,
): Promise<number> {
  const agg = await client.waterLog.aggregate({
    where: { userId, loggedAt: { gte: start, lt: end } },
    _sum: { amountMl: true },
  });
  return agg._sum.amountMl ?? 0;
}

export const percentOf = (value: number, goal: number) =>
  goal > 0 ? Math.min(100, round1((value / goal) * 100)) : 0;

export async function quickLogWater(userId: string, amountMl: number) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const now = new Date();
  const { start, end, dayStamp } = dayBounds(now, user.timezone);
  const goalMl = dailyWaterGoalMl(user.weightKg);

  return prisma.$transaction(async (tx) => {
    // Serializa requisições do mesmo usuário: o total e "goalReachedNow" ficam consistentes.
    await lockUserStreak(tx, userId);

    const log = await tx.waterLog.create({ data: { userId, amountMl, loggedAt: now } });
    const totalTodayMl = await sumWaterBetween(tx, userId, start, end);
    const goalReachedNow = totalTodayMl >= goalMl && totalTodayMl - amountMl < goalMl;

    const streakRow = await recomputeStreaks(tx, user, ['water']);

    return {
      log: { id: log.id, amountMl: log.amountMl, loggedAt: log.loggedAt.toISOString() },
      totalTodayMl,
      goalMl,
      percentComplete: percentOf(totalTodayMl, goalMl),
      goalReachedNow,
      streak: effectiveStreak(streakRow, 'water', dayStamp),
    };
  });
}

export async function deleteWaterLog(userId: string, logId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const { start, end, dayStamp } = dayBounds(new Date(), user.timezone);
  const goalMl = dailyWaterGoalMl(user.weightKg);

  return prisma.$transaction(async (tx) => {
    await lockUserStreak(tx, userId);

    const { count } = await tx.waterLog.deleteMany({ where: { id: logId, userId } });
    if (count === 0) {
      throw new AppError(404, 'WATER_LOG_NOT_FOUND', 'Registro de água não encontrado');
    }

    const totalTodayMl = await sumWaterBetween(tx, userId, start, end);
    const streakRow = await recomputeStreaks(tx, user, ['water']);

    return {
      deletedId: logId,
      totalTodayMl,
      goalMl,
      percentComplete: percentOf(totalTodayMl, goalMl),
      goalReached: totalTodayMl >= goalMl,
      streak: effectiveStreak(streakRow, 'water', dayStamp),
    };
  });
}
