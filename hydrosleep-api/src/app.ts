import cors from '@fastify/cors';
import Fastify from 'fastify';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { env } from './env';
import { prisma } from './lib/prisma';
import authPlugin from './plugins/auth';
import cronPlugin from './plugins/cron';
import errorHandlerPlugin from './plugins/error-handler';
import { authRoutes } from './routes/auth.routes';
import { dashboardRoutes } from './routes/dashboard.routes';
import { meRoutes } from './routes/me.routes';
import { reportRoutes } from './routes/report.routes';
import { sleepRoutes } from './routes/sleep.routes';
import { waterRoutes } from './routes/water.routes';

export async function buildApp() {
  const app = Fastify({
    logger:
      env.NODE_ENV === 'development'
        ? { level: 'info', transport: { target: 'pino-pretty' } }
        : { level: 'info' },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.addHook('onClose', async () => {
    await prisma.$disconnect();
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN.split(',').map((o) => o.trim()),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  await app.register(errorHandlerPlugin);
  await app.register(authPlugin);

  app.get('/health', async () => ({ status: 'ok' }));

  await app.register(authRoutes);
  await app.register(meRoutes);
  await app.register(waterRoutes);
  await app.register(sleepRoutes);
  await app.register(dashboardRoutes);
  await app.register(reportRoutes);

  await app.register(cronPlugin);

  return app;
}
