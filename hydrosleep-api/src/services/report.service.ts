import type { User } from '@prisma/client';
import { DateTime } from 'luxon';
import { prisma } from '../lib/prisma';
import { round1 } from '../lib/time';

const WEEK_DAYS = 7;

/** Variação percentual; 0 se não há semana anterior (ou ela era 0). */
function diffPercent(current: number, previous: number | null | undefined): number {
  if (!previous || previous <= 0) return 0;
  return round1(((current - previous) / previous) * 100);
}

/**
 * Gera (ou regenera, de forma idempotente) o relatório dos últimos 7 dias do usuário.
 *
 * Janela: [início do dia local de hoje + 1 dia - 7 dias, início do dia local de amanhã).
 * Quando o job roda no domingo às 23:55, cobre segunda -> domingo.
 *
 * Métricas:
 *  - avgWaterMl: total de água na janela / 7 (dias sem registro contam como 0)
 *  - avgSleepMinutes: média diária de sono considerando apenas dias com sono
 *    registrado (sessões COMPLETED agrupadas pelo dia local em que o usuário acordou)
 */
export async function generateWeeklyReportForUser(user: User, now = new Date()) {
  const weekEndLocal = DateTime.fromJSDate(now, { zone: user.timezone })
    .startOf('day')
    .plus({ days: 1 });
  const weekStartLocal = weekEndLocal.minus({ days: WEEK_DAYS });
  const weekStart = weekStartLocal.toJSDate();
  const weekEnd = weekEndLocal.toJSDate();

  const [waterAgg, sleepSessions, previous] = await Promise.all([
    prisma.waterLog.aggregate({
      where: { userId: user.id, loggedAt: { gte: weekStart, lt: weekEnd } },
      _sum: { amountMl: true },
    }),
    prisma.sleepSession.findMany({
      where: {
        userId: user.id,
        status: 'COMPLETED',
        endedAt: { gte: weekStart, lt: weekEnd },
      },
      select: { startedAt: true, endedAt: true },
    }),
    prisma.weeklyReport.findFirst({
      where: { userId: user.id, weekStart: { lt: weekStart } },
      orderBy: { weekStart: 'desc' },
    }),
  ]);

  const avgWaterMl = Math.round((waterAgg._sum.amountMl ?? 0) / WEEK_DAYS);

  const minutesPerDay = new Map<string, number>();
  for (const s of sleepSessions) {
    if (!s.endedAt) continue;
    const key = DateTime.fromJSDate(s.endedAt, { zone: user.timezone }).toISODate()!;
    const minutes = Math.round((s.endedAt.getTime() - s.startedAt.getTime()) / 60_000);
    minutesPerDay.set(key, (minutesPerDay.get(key) ?? 0) + minutes);
  }
  const avgSleepMinutes = minutesPerDay.size
    ? Math.round([...minutesPerDay.values()].reduce((a, b) => a + b, 0) / minutesPerDay.size)
    : 0;

  const data = {
    weekEnd,
    avgWaterMl,
    avgSleepMinutes,
    waterDiffPercent: diffPercent(avgWaterMl, previous?.avgWaterMl),
    sleepDiffPercent: diffPercent(avgSleepMinutes, previous?.avgSleepMinutes),
  };

  return prisma.weeklyReport.upsert({
    where: { userId_weekStart: { userId: user.id, weekStart } },
    update: data,
    create: { userId: user.id, weekStart, ...data },
  });
}

export async function listWeeklyReports(userId: string, limit: number) {
  const reports = await prisma.weeklyReport.findMany({
    where: { userId },
    orderBy: { weekStart: 'desc' },
    take: limit,
  });

  return reports.map((r) => ({
    id: r.id,
    weekStart: r.weekStart.toISOString(),
    weekEnd: r.weekEnd.toISOString(),
    avgWaterMl: r.avgWaterMl,
    avgSleepMinutes: r.avgSleepMinutes,
    waterDiffPercent: r.waterDiffPercent,
    sleepDiffPercent: r.sleepDiffPercent,
    createdAt: r.createdAt.toISOString(),
  }));
}
