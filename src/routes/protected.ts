import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

export default fp(async (fastify: FastifyInstance) => {
  // export default async function (fastify: FastifyInstance) {
  // 👤 Basic auth
  fastify.get(
    "/me",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Get current user",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return { user: req.user };
    },
  );

  // 📊 View reports
  fastify.get(
    "/reports",
    {
      schema: {
        security: [{ oauth2: ["report:view"] }],
        description: "Requires report:view permission",
      },
      preHandler: [
        fastify.authenticate,
        fastify.requirePermissions(["report:view"]),
      ],
    },
    async () => {
      return { data: "reports data" };
    },
  );

  // 📤 Export reports
  fastify.post(
    "/reports/export",
    {
      schema: {
        security: [{ oauth2: ["report:export"] }],
        description: "Requires report:export permission",
      },
      preHandler: [
        fastify.authenticate,
        fastify.requirePermissions(["report:export"]),
      ],
    },
    async () => {
      return { message: "export started" };
    },
  );
});
