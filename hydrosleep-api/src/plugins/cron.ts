import fp from 'fastify-plugin';
import { env } from '../env';
import { scheduleWeeklyReportJob } from '../jobs/weekly-report.job';

export default fp(async (app) => {
  if (!env.ENABLE_CRON) {
    app.log.info('Cron desabilitado (ENABLE_CRON=false)');
    return;
  }
  scheduleWeeklyReportJob(app);
});
