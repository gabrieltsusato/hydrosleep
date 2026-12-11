import type { FastifyBaseLogger, FastifyInstance } from 'fastify';
import cron from 'node-cron';
import { env } from '../env';
import { prisma } from '../lib/prisma';
import { generateWeeklyReportForUser } from '../services/report.service';

export const WEEKLY_REPORT_CRON = '55 23 * * 0'; // domingo, 23:55

const BATCH_SIZE = 200;

export async function runWeeklyReportJob(log: FastifyBaseLogger | Console = console) {
  const now = new Date();
  let cursor: string | undefined;
  let ok = 0;
  let failed = 0;

  for (;;) {
    const users = await prisma.user.findMany({
      take: BATCH_SIZE,
      orderBy: { id: 'asc' },
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    });
    if (users.length === 0) break;

    for (const user of users) {
      try {
        await generateWeeklyReportForUser(user, now);
        ok++;
      } catch (err) {
        failed++;
        log.error({ err, userId: user.id }, 'Falha ao gerar relatório semanal');
      }
    }
    cursor = users[users.length - 1].id;
  }

  log.info({ ok, failed }, 'Job de relatório semanal finalizado');
}

export function scheduleWeeklyReportJob(app: FastifyInstance) {
  let running = false;

  const task = cron.schedule(
    WEEKLY_REPORT_CRON,
    () => {
      if (running) return; // evita sobreposição
      running = true;
      runWeeklyReportJob(app.log)
        .catch((err) => app.log.error({ err }, 'Job semanal falhou'))
        .finally(() => {
          running = false;
        });
    },
    { timezone: env.CRON_TIMEZONE },
  );

  app.addHook('onClose', async () => {
    task.stop();
  });

  app.log.info(`Job semanal agendado: "${WEEKLY_REPORT_CRON}" (${env.CRON_TIMEZONE})`);
}
