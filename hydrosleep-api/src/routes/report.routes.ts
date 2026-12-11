import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { listReportsQuerySchema, listReportsResponseSchema } from '../schemas/report.schema';
import { listWeeklyReports } from '../services/report.service';

export const reportRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/reports/weekly',
    {
      preHandler: [app.authenticate],
      schema: { querystring: listReportsQuerySchema, response: { 200: listReportsResponseSchema } },
    },
    async (request) => ({
      reports: await listWeeklyReports(request.user.sub, request.query.limit),
    }),
  );
};
