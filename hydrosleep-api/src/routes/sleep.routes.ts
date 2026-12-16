import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  deleteSleepResponseSchema,
  finishSleepBodySchema,
  finishSleepResponseSchema,
  manualSleepBodySchema,
  manualSleepResponseSchema,
  sleepIdParamsSchema,
  startSleepResponseSchema,
} from '../schemas/sleep.schema';
import { createManualSleep, deleteSleep, finishSleep, startSleep } from '../services/sleep.service';

export const sleepRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/sleep/start',
    {
      onRequest: [app.authenticate],
      schema: { response: { 201: startSleepResponseSchema } },
    },
    async (request, reply) => reply.code(201).send(await startSleep(request.user.sub)),
  );

  app.patch(
    '/sleep/finish',
    {
      onRequest: [app.authenticate],
      schema: { body: finishSleepBodySchema, response: { 200: finishSleepResponseSchema } },
    },
    async (request) => finishSleep(request.user.sub, request.body?.qualityScore),
  );

  app.post(
    '/sleep/manual',
    {
      onRequest: [app.authenticate],
      schema: { body: manualSleepBodySchema, response: { 201: manualSleepResponseSchema } },
    },
    async (request, reply) =>
      reply.code(201).send(await createManualSleep(request.user.sub, request.body)),
  );

  app.delete(
    '/sleep/:id',
    {
      onRequest: [app.authenticate],
      schema: { params: sleepIdParamsSchema, response: { 200: deleteSleepResponseSchema } },
    },
    async (request) => deleteSleep(request.user.sub, request.params.id),
  );
};
