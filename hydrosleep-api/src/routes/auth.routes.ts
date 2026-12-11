import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import {
  authResponseSchema,
  loginBodySchema,
  registerBodySchema,
} from '../schemas/auth.schema';
import { authenticateUser, registerUser, toPublicUser } from '../services/auth.service';

export const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/auth/register',
    { schema: { body: registerBodySchema, response: { 201: authResponseSchema } } },
    async (request, reply) => {
      const user = await registerUser(request.body);
      const token = app.jwt.sign({ sub: user.id });
      return reply.code(201).send({ token, user: toPublicUser(user) });
    },
  );

  app.post(
    '/auth/login',
    { schema: { body: loginBodySchema, response: { 200: authResponseSchema } } },
    async (request) => {
      const user = await authenticateUser(request.body.email, request.body.password);
      const token = app.jwt.sign({ sub: user.id });
      return { token, user: toPublicUser(user) };
    },
  );
};
