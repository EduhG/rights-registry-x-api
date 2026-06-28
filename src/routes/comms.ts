import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

type Query = {
  startDate?: string; // ISO string
  endDate?: string;
  type?: "email" | "sms";
  page?: number;
  size?: number;
  search?: string;
};

export default fp(async (fastify: FastifyInstance) => {
  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/comms",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Dashboard Stats",
        querystring: {
          type: "object",
          properties: {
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
            type: {
              type: "string",
              enum: ["email", "sms"],
              description: "Communication channel used",
              // example: "2024-03-31T23:59:59",
            },
            page: {
              type: "integer",
              minimum: 1,
              default: 1,
            },
            size: {
              type: "integer",
              minimum: 1,
              default: 20,
            },
            search: {
              type: "string",
              description: "Search term for filtering communications",
            },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const {
        startDate,
        endDate,
        type,
        search,
        page = 1,
        size = 20,
      } = req.query;
      const limit = Number(size);
      const offset = (Number(page) - 1) * limit;

      const filter: any = {};
      if (search) filter.recipient = { $regex: search, $options: "i" };
      if (type) filter.type = { $regex: type, $options: "i" };
      if (startDate) filter.createdAt.$gte = new Date(startDate); // Start date inclusive
      if (endDate) filter.createdAt.$lte = new Date(endDate); // End date inclusive

      const comms = await fastify.mongo
        .db!.collection("nrr-comms")
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(offset > 0 ? offset : 0)
        .limit(limit)
        .toArray();

      return comms.map(({ _id, __v, ...rest }) => ({
        id: _id,
        ...rest,
      }));
    },
  );
});
