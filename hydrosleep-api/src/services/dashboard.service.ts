import type { SleepSession, User } from '@prisma/client';
import { dailyWaterGoalMl, isSleepGoalMet, sleepDurationMinutes } from '../lib/goals';
import { prisma } from '../lib/prisma';
import { dayBounds } from '../lib/time';
import { expireStaleSession } from './sleep.service';
import { effectiveStreak } from './streak.service';
import { percentOf, sumWaterBetween } from './water.service';

const RECENT_SLEEP_LIMIT = 5;
const TODAY_LOGS_LIMIT = 50;

function toSummary(s: SleepSession, user: User) {
  // Só chamado para sessões COMPLETED (endedAt sempre preenchido).
  const endedAt = s.endedAt as Date;
  const durationMinutes = sleepDurationMinutes(s.startedAt, endedAt);
  return {
    sessionId: s.id,
    startedAt: s.startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationMinutes,
    qualityScore: s.qualityScore,
    metGoal: isSleepGoalMet(durationMinutes, user),
  };
}

export async function getTodayDashboard(userId: string) {
  const now = new Date();

  // Auto-expiração: sessão aberta há mais de 16h vira EXPIRED antes de montar o painel.
  const hadExpiredSession = await expireStaleSession(prisma, userId, now);

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { streak: true },
  });

  const { start, end, dayStamp } = dayBounds(now, user.timezone);
  const goalMl = dailyWaterGoalMl(user.weightKg);

  const [consumedMl, todayLogs, active, recent] = await Promise.all([
    sumWaterBetween(prisma, userId, start, end),
    prisma.waterLog.findMany({
      where: { userId, loggedAt: { gte: start, lt: end } },
      orderBy: { loggedAt: 'desc' },
      take: TODAY_LOGS_LIMIT,
      select: { id: true, amountMl: true, loggedAt: true },
    }),
    prisma.sleepSession.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    }),
    prisma.sleepSession.findMany({
      where: { userId, status: 'COMPLETED', endedAt: { not: null } },
      orderBy: { endedAt: 'desc' },
      take: RECENT_SLEEP_LIMIT,
    }),
  ]);

  const recentSessions = recent.map((s) => toSummary(s, user));

  return {
    date: dayStamp.toISOString().slice(0, 10),
    timezone: user.timezone,
    hadExpiredSession,
    water: {
      consumedMl,
      goalMl,
      percentComplete: percentOf(consumedMl, goalMl),
      goalReached: consumedMl >= goalMl,
      todayLogs: todayLogs.map((l) => ({
        id: l.id,
        amountMl: l.amountMl,
        loggedAt: l.loggedAt.toISOString(),
      })),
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
      lastSession: recentSessions[0] ?? null,
      recentSessions,
    },
    streaks: {
      water: effectiveStreak(user.streak, 'water', dayStamp),
      sleep: effectiveStreak(user.streak, 'sleep', dayStamp),
    },
  };
}
