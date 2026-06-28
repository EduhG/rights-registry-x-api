import fp from "fastify-plugin";
import fastifyJwtJwks from "fastify-jwt-jwks";
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { config } from "../config/env";

export default fp(async (fastify: FastifyInstance) => {
  await fastify.register(fastifyJwtJwks, {
    jwksUrl: config.jwksUri,
    audience: "account",
    issuer: config.issuer,
    secretsTtl: 1000,
  });

  const requirePermissions =
    (required: string[]) =>
    async (request: FastifyRequest, reply: FastifyReply) => {
      const user = request.user;

      const userPermissions = user.permissions ?? [];
      const hasAll = required.every((p) => userPermissions.includes(p));

      if (!hasAll) {
        return reply.code(403).send({
          message: "Forbidden",
          required,
          userPermissions,
        });
      }
    };

  fastify.decorate("requirePermissions", requirePermissions);
});
