import type { User } from '@prisma/client';
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { env } from '../env';
import { AppError } from '../errors';
import { prisma } from '../lib/prisma';
import { registerBodySchema } from '../schemas/auth.schema';
import { dailyWaterGoalMl } from './water.service';

type RegisterInput = z.infer<typeof registerBodySchema>;

export async function registerUser(input: RegisterInput): Promise<User> {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw new AppError(409, 'EMAIL_IN_USE', 'E-mail já cadastrado');

  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_ROUNDS);

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      weightKg: input.weightKg,
      timezone: input.timezone,
      sleepGoalMinMinutes: input.sleepGoalMinMinutes,
      sleepGoalMaxMinutes: input.sleepGoalMaxMinutes,
      streak: { create: {} },
    },
  });
}

export async function authenticateUser(email: string, password: string): Promise<User> {
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'E-mail ou senha inválidos');
  return user;
}

export function toPublicUser(user: User) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    weightKg: user.weightKg,
    timezone: user.timezone,
    sleepGoalMinMinutes: user.sleepGoalMinMinutes,
    sleepGoalMaxMinutes: user.sleepGoalMaxMinutes,
    dailyWaterGoalMl: dailyWaterGoalMl(user.weightKg),
  };
}
