import type { Prisma, UserStreak } from '@prisma/client';
import { DAY_MS } from '../lib/time';

export type StreakKind = 'water' | 'sleep';

/**
 * Registra que a meta de `kind` foi batida no dia civil `dayStamp`
 * (meia-noite UTC do dia local do usuário).
 *
 * Regras:
 *  - mesmo dia já contabilizado (ou dia anterior ao último) -> não muda nada (idempotente)
 *  - dia imediatamente seguinte ao último -> current + 1
 *  - qualquer outro caso (lacuna ou primeiro registro) -> current = 1
 *  - best = max(best, current)
 *
 * Deve ser chamada dentro de uma transação. O SELECT ... FOR UPDATE serializa
 * requisições concorrentes do mesmo usuário.
 */
export async function registerGoalHit(
  tx: Prisma.TransactionClient,
  userId: string,
  kind: StreakKind,
  dayStamp: Date,
): Promise<{ streak: UserStreak; changed: boolean }> {
  await tx.userStreak.upsert({ where: { userId }, update: {}, create: { userId } });
  await tx.$queryRaw`SELECT "id" FROM "UserStreak" WHERE "userId" = ${userId}::uuid FOR UPDATE`;

  const streak = await tx.userStreak.findUniqueOrThrow({ where: { userId } });

  const last = kind === 'water' ? streak.lastWaterGoalDate : streak.lastSleepGoalDate;
  const current = kind === 'water' ? streak.currentWaterStreak : streak.currentSleepStreak;
  const best = kind === 'water' ? streak.bestWaterStreak : streak.bestSleepStreak;

  let next = 1;
  if (last) {
    const diffDays = Math.round((dayStamp.getTime() - last.getTime()) / DAY_MS);
    if (diffDays <= 0) return { streak, changed: false };
    next = diffDays === 1 ? current + 1 : 1;
  }
  const nextBest = Math.max(best, next);

  const updated = await tx.userStreak.update({
    where: { userId },
    data:
      kind === 'water'
        ? { currentWaterStreak: next, bestWaterStreak: nextBest, lastWaterGoalDate: dayStamp }
        : { currentSleepStreak: next, bestSleepStreak: nextBest, lastSleepGoalDate: dayStamp },
  });

  return { streak: updated, changed: true };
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
