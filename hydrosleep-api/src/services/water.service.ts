import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { dayBounds, round1 } from '../lib/time';
import { registerGoalHit } from './streak.service';

/** Meta diária: peso (kg) * 35 ml. */
export const dailyWaterGoalMl = (weightKg: number) => Math.round(weightKg * 35);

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
    const log = await tx.waterLog.create({ data: { userId, amountMl, loggedAt: now } });
    const totalTodayMl = await sumWaterBetween(tx, userId, start, end);

    // registerGoalHit é idempotente por dia: só "changed" na primeira vez que a meta é batida.
    let goalReachedNow = false;
    let streak = await tx.userStreak.findUnique({ where: { userId } });
    if (totalTodayMl >= goalMl) {
      const result = await registerGoalHit(tx, userId, 'water', dayStamp);
      goalReachedNow = result.changed;
      streak = result.streak;
    }

    return {
      log: { id: log.id, amountMl: log.amountMl, loggedAt: log.loggedAt.toISOString() },
      totalTodayMl,
      goalMl,
      percentComplete: percentOf(totalTodayMl, goalMl),
      goalReachedNow,
      streak: {
        current: streak?.currentWaterStreak ?? 0,
        best: streak?.bestWaterStreak ?? 0,
      },
    };
  });
}
