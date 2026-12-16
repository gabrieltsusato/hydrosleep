import type { Prisma, User, UserStreak } from '@prisma/client';
import { DateTime } from 'luxon';
import { dailyWaterGoalMl, isSleepGoalMet, sleepDurationMinutes } from '../lib/goals';
import { computeStreakFromDays } from '../lib/streak-calc';
import { DAY_MS, toDayStamp } from '../lib/time';

export type StreakKind = 'water' | 'sleep';

/** Campos do usuário que definem quando uma meta é considerada batida. */
export type StreakUser = Pick<
  User,
  'id' | 'weightKg' | 'timezone' | 'sleepGoalMinMinutes' | 'sleepGoalMaxMinutes'
>;

/**
 * Garante que a linha de UserStreak existe e a trava (SELECT ... FOR UPDATE) até o fim da transação.
 * Toda mutação de água/sono de um usuário chama isto primeiro: requisições concorrentes
 * do mesmo usuário passam a ser serializadas (inclusive "iniciar sono" duplicado).
 */
export async function lockUserStreak(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.userStreak.upsert({ where: { userId }, update: {}, create: { userId } });
  await tx.$queryRaw`SELECT "id" FROM "UserStreak" WHERE "userId" = ${userId}::uuid FOR UPDATE`;
}

/** Dias civis (meia-noite UTC do dia local) em que a soma de água bateu a meta atual. */
async function waterGoalDays(tx: Prisma.TransactionClient, user: StreakUser): Promise<Date[]> {
  const goalMl = dailyWaterGoalMl(user.weightKg);
  const rows = await tx.$queryRaw<{ day: string }[]>`
    SELECT to_char((("loggedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${user.timezone}::text)::date, 'YYYY-MM-DD') AS day
    FROM "WaterLog"
    WHERE "userId" = ${user.id}::uuid
    GROUP BY 1
    HAVING SUM("amountMl") >= ${goalMl}::bigint
    ORDER BY 1`;
  return rows.map((r) => new Date(`${r.day}T00:00:00.000Z`));
}

/**
 * Dias civis (dia em que o usuário ACORDOU, no fuso dele) com ao menos uma sessão
 * COMPLETED que bateu a meta. Sessões EXPIRED/IN_PROGRESS nunca contam.
 */
async function sleepGoalDays(tx: Prisma.TransactionClient, user: StreakUser): Promise<Date[]> {
  const sessions = await tx.sleepSession.findMany({
    where: { userId: user.id, status: 'COMPLETED', endedAt: { not: null } },
    select: { startedAt: true, endedAt: true },
  });
  const days: Date[] = [];
  for (const s of sessions) {
    if (!s.endedAt) continue;
    if (isSleepGoalMet(sleepDurationMinutes(s.startedAt, s.endedAt), user)) {
      days.push(toDayStamp(DateTime.fromJSDate(s.endedAt, { zone: user.timezone })));
    }
  }
  return days;
}

/**
 * Recalcula os streaks de forma determinística a partir do histórico real
 * (WaterLog / SleepSession) e grava em UserStreak. Deve rodar dentro de uma transação,
 * depois de qualquer criação, finalização ou exclusão de registro.
 *
 * A validade dos dias históricos usa a meta ATUAL do usuário (peso, fuso, metas de sono):
 * ao alterar o perfil, os streaks são recalculados com os novos valores.
 */
export async function recomputeStreaks(
  tx: Prisma.TransactionClient,
  user: StreakUser,
  kinds: StreakKind[] = ['water', 'sleep'],
): Promise<UserStreak> {
  await lockUserStreak(tx, user.id);

  const data: Prisma.UserStreakUpdateInput = {};
  if (kinds.includes('water')) {
    const r = computeStreakFromDays(await waterGoalDays(tx, user));
    data.currentWaterStreak = r.current;
    data.bestWaterStreak = r.best;
    data.lastWaterGoalDate = r.lastDate;
  }
  if (kinds.includes('sleep')) {
    const r = computeStreakFromDays(await sleepGoalDays(tx, user));
    data.currentSleepStreak = r.current;
    data.bestSleepStreak = r.best;
    data.lastSleepGoalDate = r.lastDate;
  }
  return tx.userStreak.update({ where: { userId: user.id }, data });
}

/**
 * Streak "efetivo" para exibição: se o último dia batido foi anteontem ou antes,
 * a sequência já quebrou e deve aparecer como 0 (mesmo que o banco ainda guarde o valor antigo).
 * Se foi ontem, a sequência continua viva (o dia de hoje ainda pode ser cumprido).
 */
export function effectiveStreak(
  streak: UserStreak | null,
  kind: StreakKind,
  todayStamp: Date,
): { current: number; best: number } {
  if (!streak) return { current: 0, best: 0 };

  const last = kind === 'water' ? streak.lastWaterGoalDate : streak.lastSleepGoalDate;
  const current = kind === 'water' ? streak.currentWaterStreak : streak.currentSleepStreak;
  const best = kind === 'water' ? streak.bestWaterStreak : streak.bestSleepStreak;

  const alive = !!last && Math.round((todayStamp.getTime() - last.getTime()) / DAY_MS) <= 1;
  return { current: alive ? current : 0, best };
}
