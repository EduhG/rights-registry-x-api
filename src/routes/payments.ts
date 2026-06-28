import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

type Query = {
  startDate?: string; // ISO string
  endDate?: string;
  closed?: string;
  page?: number;
  size?: number;
};

interface Params {
  invoiceId: string;
}

export default fp(async (fastify: FastifyInstance) => {
  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/payments/metrics",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Payment Metrics",
      },
      preHandler: [fastify.authenticate],
    },
    async (req, reply) => {
      const paymentsSummaryQuery = `
        SELECT
          COALESCE(SUM(
            CASE
              WHEN created_at >= CURRENT_DATE
              THEN amount
              ELSE 0
            END
          ), 0) AS today_total,

          COALESCE(SUM(
            CASE
              WHEN created_at >= date_trunc('month', CURRENT_DATE)
              THEN amount
              ELSE 0
            END
          ), 0) AS month_total,

          COALESCE(SUM(
            CASE
              WHEN created_at >= date_trunc('quarter', CURRENT_DATE)
              THEN amount
              ELSE 0
            END
          ), 0) AS quarter_total,

          COALESCE(SUM(
            CASE
              WHEN created_at >= date_trunc('year', CURRENT_DATE)
              THEN amount
              ELSE 0
            END
          ), 0) AS year_total

        FROM payments;
      `;

      const summary = (await fastify.pg.query(paymentsSummaryQuery)).rows[0];

      return {
        today: Number(summary.today_total),
        month: Number(summary.month_total),
        quarter: Number(summary.quarter_total),
        year: Number(summary.year_total),
      };
    },
  );
});
