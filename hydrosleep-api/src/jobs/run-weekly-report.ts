// Execução manual do job (útil para testes): npm run job:weekly
import { prisma } from '../lib/prisma';
import { runWeeklyReportJob } from './weekly-report.job';

runWeeklyReportJob(console)
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
