import { DateTime } from 'luxon';
import { AppError } from '../errors';
import { prisma } from '../lib/prisma';
import { toDayStamp } from '../lib/time';
import { registerGoalHit } from './streak.service';

export async function startSleep(userId: string) {
  return prisma.$transaction(async (tx) => {
    const active = await tx.sleepSession.findFirst({ where: { userId, status: 'IN_PROGRESS' } });
    if (active) {
      throw new AppError(409, 'SLEEP_ALREADY_IN_PROGRESS', 'Já existe uma sessão de sono em andamento');
    }
    // Índice único parcial (prisma/extra_constraints.sql) cobre a corrida entre requests.
    return tx.sleepSession.create({
      data: { userId, startedAt: new Date(), status: 'IN_PROGRESS' },
    });
  });
}

export async function finishSleep(userId: string, qualityScore?: number) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  return prisma.$transaction(async (tx) => {
    const active = await tx.sleepSession.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    });
    if (!active) {
      throw new AppError(404, 'NO_SLEEP_IN_PROGRESS', 'Nenhuma sessão de sono em andamento');
    }

    const endedAt = new Date();
    const durationMinutes = Math.max(
      0,
      Math.round((endedAt.getTime() - active.startedAt.getTime()) / 60_000),
    );

    // Guarda contra dois "finish" simultâneos.
    const { count } = await tx.sleepSession.updateMany({
      where: { id: active.id, status: 'IN_PROGRESS' },
      data: { endedAt, status: 'COMPLETED', qualityScore: qualityScore ?? null },
    });
    if (count === 0) {
      throw new AppError(409, 'SLEEP_ALREADY_FINISHED', 'A sessão de sono já foi encerrada');
    }
    const session = await tx.sleepSession.findUniqueOrThrow({ where: { id: active.id } });

    const metGoal =
      durationMinutes >= user.sleepGoalMinMinutes && durationMinutes <= user.sleepGoalMaxMinutes;

    let streak = await tx.userStreak.findUnique({ where: { userId } });
    if (metGoal) {
      // O dia contabilizado é o dia em que o usuário ACORDOU (endedAt), no fuso dele.
      const wakeDay = toDayStamp(DateTime.fromJSDate(endedAt, { zone: user.timezone }));
      streak = (await registerGoalHit(tx, userId, 'sleep', wakeDay)).streak;
    }

    return {
      session: {
        id: session.id,
        startedAt: session.startedAt.toISOString(),
        endedAt: session.endedAt?.toISOString() ?? null,
        status: session.status,
        qualityScore: session.qualityScore,
      },
      durationMinutes,
      metGoal,
      streak: {
        current: streak?.currentSleepStreak ?? 0,
        best: streak?.bestSleepStreak ?? 0,
      },
    };
  });
}
