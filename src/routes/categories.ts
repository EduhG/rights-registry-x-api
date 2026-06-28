import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

interface Params {
  id: string;
}

const BodyJsonSchema = {
  type: "object",
  required: ["name"],
  properties: {
    name: { type: "string", minimum: 0 },
  },
};

export default fp(async (fastify: FastifyInstance) => {
  fastify.get(
    "/api/v1.0/categories/metrics",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Category Metrics",
      },
      preHandler: [fastify.authenticate],
    },
    async (req, reply) => {
      const summaryQuery = `
        SELECT
          (SELECT COUNT(*) FROM copyright_categories) AS total_categories,
          (SELECT COUNT(*) FROM copyright_sub_categories) AS total_sub_categories;
      `;

      const summary = (await fastify.pg.query(summaryQuery)).rows[0];

      return {
        totalCategories: Number(summary.total_categories),
        activeCategories: Number(summary.total_categories),
        inactiveCategories: 0,
        totalSubCategories: Number(summary.total_sub_categories),
      };
    },
  );

  fastify.get(
    "/api/v1.0/categories",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Copyright Categories",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const response = await fastify.api.get(`/api/v1.0/categories`);

      return response.data;
    },
  );

  fastify.put<{ Params: Params }>(
    "/api/v1.0/categories/:id",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Updated Category Name",
        body: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", minimum: 0 },
            description: { type: "string", minimum: 0 },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return {
        message: "Request processed successfully.",
      };
    },
  );

  fastify.delete<{ Params: Params }>(
    "/api/v1.0/categories/:id",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Delete Category",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return {
        message: "Request processed successfully.",
      };
    },
  );

  fastify.put<{ Params: Params }>(
    "/api/v1.0/categories/:id/status",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Update Category Status",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return {
        message: "Request processed successfully.",
      };
    },
  );

  fastify.put<{ Params: Params }>(
    "/api/v1.0/subcategories/:id",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Updated Subcategory Name",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return {
        message: "Request processed successfully.",
      };
    },
  );

  fastify.delete<{ Params: Params }>(
    "/api/v1.0/subcategories/:id",
    {
      schema: {
        tags: ["Categories"],
        security: [{ oauth2: ["openid"] }],
        description: "Delete Subcategory",
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      return {
        message: "Request processed successfully.",
      };
    },
  );
});
