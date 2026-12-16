import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  deleteWaterResponseSchema,
  quickWaterBodySchema,
  quickWaterResponseSchema,
  waterLogParamsSchema,
} from '../schemas/water.schema';
import { deleteWaterLog, quickLogWater } from '../services/water.service';

export const waterRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/water/quick',
    {
      onRequest: [app.authenticate],
      schema: { body: quickWaterBodySchema, response: { 201: quickWaterResponseSchema } },
    },
    async (request, reply) => {
      const result = await quickLogWater(request.user.sub, request.body.amountMl);
      return reply.code(201).send(result);
    },
  );

  app.delete(
    '/water/:id',
    {
      onRequest: [app.authenticate],
      schema: { params: waterLogParamsSchema, response: { 200: deleteWaterResponseSchema } },
    },
    async (request) => deleteWaterLog(request.user.sub, request.params.id),
  );
};
