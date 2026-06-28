import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

type Query = {
  startDate?: string; // ISO string
  endDate?: string;
  closed?: string;
  resolved?: string;
  page?: number;
  size?: number;
};

interface Params {
  id: string;
}

export default fp(async (fastify: FastifyInstance) => {
  fastify.get(
    "/api/v1.0/profile/all",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Fetch all users",
        tags: ["Users"],
        querystring: {
          type: "object",
          properties: {
            page: {
              type: "integer",
              minimum: 1,
              default: 1,
            },
            size: {
              type: "integer",
              minimum: 1,
              maximum: 100,
              default: 20,
            },
            individual: {
              type: "boolean",
              default: true,
            },
            startDate: {
              type: "string",
              format: "date-time",
              description: "Start date (ISO 8601)",
              // example: "2024-01-01T00:00:00",
            },
            endDate: {
              type: "string",
              format: "date-time",
              description: "End date (ISO 8601)",
              // example: "2024-03-31T23:59:59",
            },
            q: {
              type: "string",
            },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const {
        page = 1,
        size = 20,
        individual,
        startDate,
        endDate,
        q,
      } = req.query as {
        page?: number;
        size?: number;
        individual?: boolean;
        startDate?: string;
        endDate?: string;
        q?: string;
      };

      const response = await fastify.coreApi.request({
        method: "GET",
        url: "/profile/all",
        params: {
          page,
          size,
          individual,
          startDate,
          endDate,
          q,
        },
      });

      const enrichedUsers = await fastify.identityService.enrichUsers(
        response.data?.data || [],
      );

      return {
        ...response.data,
        data: enrichedUsers,
      };
    },
  );
});
