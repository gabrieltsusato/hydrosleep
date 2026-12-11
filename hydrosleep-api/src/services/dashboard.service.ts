import { prisma } from '../lib/prisma';
import { dayBounds } from '../lib/time';
import { effectiveStreak } from './streak.service';
import { dailyWaterGoalMl, percentOf, sumWaterBetween } from './water.service';

export async function getTodayDashboard(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { streak: true },
  });

  const now = new Date();
  const { start, end, dayStamp } = dayBounds(now, user.timezone);
  const goalMl = dailyWaterGoalMl(user.weightKg);

  const [consumedMl, active, last] = await Promise.all([
    sumWaterBetween(prisma, userId, start, end),
    prisma.sleepSession.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    }),
    prisma.sleepSession.findFirst({
      where: { userId, status: 'COMPLETED', endedAt: { not: null } },
      orderBy: { endedAt: 'desc' },
    }),
  ]);

  const lastSession =
    last && last.endedAt
      ? (() => {
          const durationMinutes = Math.round(
            (last.endedAt.getTime() - last.startedAt.getTime()) / 60_000,
          );
          return {
            sessionId: last.id,
            startedAt: last.startedAt.toISOString(),
            endedAt: last.endedAt.toISOString(),
            durationMinutes,
            qualityScore: last.qualityScore,
            metGoal:
              durationMinutes >= user.sleepGoalMinMinutes &&
              durationMinutes <= user.sleepGoalMaxMinutes,
          };
        })()
      : null;

  return {
    date: dayStamp.toISOString().slice(0, 10),
    timezone: user.timezone,
    water: {
      consumedMl,
      goalMl,
      percentComplete: percentOf(consumedMl, goalMl),
      goalReached: consumedMl >= goalMl,
    },
    sleep: {
      status: active ? ('SLEEPING' as const) : ('AWAKE' as const),
      goal: { minMinutes: user.sleepGoalMinMinutes, maxMinutes: user.sleepGoalMaxMinutes },
      inProgress: active
        ? {
            sessionId: active.id,
            startedAt: active.startedAt.toISOString(),
            elapsedMinutes: Math.round((now.getTime() - active.startedAt.getTime()) / 60_000),
          }
        : null,
      lastSession,
    },
    streaks: {
      water: effectiveStreak(user.streak, 'water', dayStamp),
      sleep: effectiveStreak(user.streak, 'sleep', dayStamp),
    },
  };
}
