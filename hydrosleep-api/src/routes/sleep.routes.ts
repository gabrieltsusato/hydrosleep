import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  finishSleepBodySchema,
  finishSleepResponseSchema,
  startSleepResponseSchema,
} from '../schemas/sleep.schema';
import { finishSleep, startSleep } from '../services/sleep.service';

export const sleepRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/sleep/start',
    {
      preHandler: [app.authenticate],
      schema: { response: { 201: startSleepResponseSchema } },
    },
    async (request, reply) => {
      const s = await startSleep(request.user.sub);
      return reply.code(201).send({
        session: {
          id: s.id,
          startedAt: s.startedAt.toISOString(),
          endedAt: null,
          status: s.status,
          qualityScore: s.qualityScore,
        },
      });
    },
  );

  app.patch(
    '/sleep/finish',
    {
      preHandler: [app.authenticate],
      schema: { body: finishSleepBodySchema, response: { 200: finishSleepResponseSchema } },
    },
    async (request) => finishSleep(request.user.sub, request.body?.qualityScore),
  );
};
