import { prisma } from '../lib/prisma';
import { recomputeStreaks } from '../services/streak.service';

/**
 * Backfill único: recalcula os streaks de todos os usuários a partir do histórico real.
 * Rode uma vez após o deploy desta versão:  npm run job:recompute-streaks
 * É idempotente — pode ser repetido sem efeitos colaterais.
 */
async function main() {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      weightKg: true,
      timezone: true,
      sleepGoalMinMinutes: true,
      sleepGoalMaxMinutes: true,
    },
  });

  let ok = 0;
  let failed = 0;
  for (const user of users) {
    try {
      await prisma.$transaction((tx) => recomputeStreaks(tx, user));
      ok++;
    } catch (err) {
      failed++;
      console.error(`Falha ao recalcular streaks do usuário ${user.id}:`, err);
    }
  }
  console.log(`Streaks recalculados: ${ok} ok, ${failed} com erro (total ${users.length}).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
