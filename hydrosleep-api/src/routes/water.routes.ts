import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { quickWaterBodySchema, quickWaterResponseSchema } from '../schemas/water.schema';
import { quickLogWater } from '../services/water.service';

export const waterRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/water/quick',
    {
      preHandler: [app.authenticate],
      schema: { body: quickWaterBodySchema, response: { 201: quickWaterResponseSchema } },
    },
    async (request, reply) => {
      const result = await quickLogWater(request.user.sub, request.body.amountMl);
      return reply.code(201).send(result);
    },
  );
};
