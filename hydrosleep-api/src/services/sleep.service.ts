import type { Prisma, SleepSession } from '@prisma/client';
import { AppError } from '../errors';
import {
  isSleepGoalMet,
  SLEEP_SESSION_EXPIRY_HOURS,
  SLEEP_SESSION_EXPIRY_MS,
  sleepDurationMinutes,
} from '../lib/goals';
import { prisma } from '../lib/prisma';
import { dayBounds } from '../lib/time';
import { effectiveStreak, lockUserStreak, recomputeStreaks } from './streak.service';

type Db = Prisma.TransactionClient | typeof prisma;

/** Tolerância para relógio do aparelho adiantado em registros manuais. */
const FUTURE_TOLERANCE_MS = 5 * 60_000;

export function toSessionDto(s: SleepSession) {
  return {
    id: s.id,
    startedAt: s.startedAt.toISOString(),
    endedAt: s.endedAt?.toISOString() ?? null,
    status: s.status,
    qualityScore: s.qualityScore,
  };
}

/**
 * Marca como EXPIRED toda sessão IN_PROGRESS aberta há mais de 16h.
 * Sessões expiradas não entram em streaks nem em relatórios (só COMPLETED conta).
 * Retorna true se alguma sessão foi expirada agora.
 */
export async function expireStaleSession(
  db: Db,
  userId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const cutoff = new Date(now.getTime() - SLEEP_SESSION_EXPIRY_MS);
  const { count } = await db.sleepSession.updateMany({
    where: { userId, status: 'IN_PROGRESS', startedAt: { lt: cutoff } },
    data: { status: 'EXPIRED' },
  });
  return count > 0;
}

export async function startSleep(userId: string) {
  return prisma.$transaction(async (tx) => {
    // O lock serializa "iniciar sono" concorrente do mesmo usuário (evita sessões duplicadas).
    await lockUserStreak(tx, userId);

    const hadExpiredSession = await expireStaleSession(tx, userId);

    const active = await tx.sleepSession.findFirst({ where: { userId, status: 'IN_PROGRESS' } });
    if (active) {
      throw new AppError(409, 'SLEEP_ALREADY_IN_PROGRESS', 'Já existe uma sessão de sono em andamento');
    }

    const session = await tx.sleepSession.create({
      data: { userId, startedAt: new Date(), status: 'IN_PROGRESS' },
    });
    return { session: toSessionDto(session), hadExpiredSession };
  });
}

export async function finishSleep(userId: string, qualityScore?: number) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  const result = await prisma.$transaction(async (tx) => {
    await lockUserStreak(tx, userId);

    const endedAt = new Date();
    // Sem isto, uma sessão esquecida por dias contaria como "meta batida" quando não há máximo.
    const expired = await expireStaleSession(tx, userId, endedAt);

    const active = await tx.sleepSession.findFirst({
      where: { userId, status: 'IN_PROGRESS' },
      orderBy: { startedAt: 'desc' },
    });
    if (!active) return { kind: 'none' as const, expired };

    const durationMinutes = sleepDurationMinutes(active.startedAt, endedAt);
    const session = await tx.sleepSession.update({
      where: { id: active.id },
      data: { endedAt, status: 'COMPLETED', qualityScore: qualityScore ?? null },
    });

    const streakRow = await recomputeStreaks(tx, user, ['sleep']);
    const wakeDay = dayBounds(endedAt, user.timezone).dayStamp;

    return {
      kind: 'finished' as const,
      value: {
        session: toSessionDto(session),
        durationMinutes,
        metGoal: isSleepGoalMet(durationMinutes, user),
        streak: effectiveStreak(streakRow, 'sleep', wakeDay),
      },
    };
  });

  if (result.kind === 'none') {
    // A transação acima já foi confirmada, então a expiração fica gravada.
    if (result.expired) {
      throw new AppError(
        409,
        'SLEEP_SESSION_EXPIRED',
        `Sua sessão de sono estava aberta há mais de ${SLEEP_SESSION_EXPIRY_HOURS} horas e foi descartada. Use "Registrar sono manualmente".`,
      );
    }
    throw new AppError(404, 'NO_SLEEP_IN_PROGRESS', 'Nenhuma sessão de sono em andamento');
  }
  return result.value;
}

export interface ManualSleepInput {
  startedAt: Date;
  endedAt: Date;
  qualityScore?: number;
}

export async function createManualSleep(userId: string, input: ManualSleepInput) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const now = new Date();

  if (input.endedAt.getTime() > now.getTime() + FUTURE_TOLERANCE_MS) {
    throw new AppError(400, 'SLEEP_IN_FUTURE', 'O horário de acordar não pode estar no futuro');
  }

  return prisma.$transaction(async (tx) => {
    await lockUserStreak(tx, userId);

    // Uma sessão esquecida não deve bloquear o registro manual.
    const hadExpiredSession = await expireStaleSession(tx, userId, now);

    const overlap = await tx.sleepSession.findFirst({
      where: {
        userId,
        OR: [
          { status: 'COMPLETED', startedAt: { lt: input.endedAt }, endedAt: { gt: input.startedAt } },
          // Sessão em andamento não tem fim: sobrepõe tudo que termina depois do início dela.
          { status: 'IN_PROGRESS', startedAt: { lt: input.endedAt } },
        ],
      },
      select: { id: true },
    });
    if (overlap) {
      throw new AppError(409, 'SLEEP_OVERLAP', 'Esse período se sobrepõe a outro sono já registrado');
    }

    const session = await tx.sleepSession.create({
      data: {
        userId,
        startedAt: input.startedAt,
        endedAt: input.endedAt,
        status: 'COMPLETED',
        qualityScore: input.qualityScore ?? null,
      },
    });

    const durationMinutes = sleepDurationMinutes(input.startedAt, input.endedAt);
    const streakRow = await recomputeStreaks(tx, user, ['sleep']);
    const todayStamp = dayBounds(now, user.timezone).dayStamp;

    return {
      session: toSessionDto(session),
      durationMinutes,
      metGoal: isSleepGoalMet(durationMinutes, user),
      streak: effectiveStreak(streakRow, 'sleep', todayStamp),
      hadExpiredSession,
    };
  });
}

export async function deleteSleep(userId: string, sessionId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });

  return prisma.$transaction(async (tx) => {
    await lockUserStreak(tx, userId);

    const { count } = await tx.sleepSession.deleteMany({ where: { id: sessionId, userId } });
    if (count === 0) {
      throw new AppError(404, 'SLEEP_NOT_FOUND', 'Registro de sono não encontrado');
    }

    const streakRow = await recomputeStreaks(tx, user, ['sleep']);
    const todayStamp = dayBounds(new Date(), user.timezone).dayStamp;
    return { deletedId: sessionId, streak: effectiveStreak(streakRow, 'sleep', todayStamp) };
  });
}
