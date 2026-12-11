import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { todayDashboardResponseSchema } from '../schemas/dashboard.schema';
import { getTodayDashboard } from '../services/dashboard.service';

export const dashboardRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/dashboard/today',
    {
      preHandler: [app.authenticate],
      schema: { response: { 200: todayDashboardResponseSchema } },
    },
    async (request) => getTodayDashboard(request.user.sub),
  );
};
