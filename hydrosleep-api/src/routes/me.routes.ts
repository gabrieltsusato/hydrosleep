import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { publicUserSchema } from '../schemas/auth.schema';
import { updateMeBodySchema } from '../schemas/user.schema';
import { getMe, updateMe } from '../services/user.service';

export const meRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    '/me',
    { onRequest: [app.authenticate], schema: { response: { 200: publicUserSchema } } },
    async (request) => getMe(request.user.sub),
  );

  app.patch(
    '/me',
    {
      onRequest: [app.authenticate],
      schema: { body: updateMeBodySchema, response: { 200: publicUserSchema } },
    },
    async (request) => updateMe(request.user.sub, request.body),
  );
};
