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
    "/api/v1.0/invoices/metrics",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Invoice Metrics",
        querystring: {
          type: "object",
          properties: {
            startDate: {
              type: "string",
              format: "date-time",
              description: "Start date (ISO 8601)",
            },
            endDate: {
              type: "string",
              format: "date-time",
              description: "End date (ISO 8601)",
            },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req, reply) => {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      // Optional date filter (reusable)
      const dateFilter =
        start && end ? `WHERE created_at BETWEEN $1 AND $2` : "";

      const params = start && end ? [start, end] : [];

      const invoiceSummaryQuery = `
        SELECT
            COUNT(*) AS total,
            COUNT(*) FILTER (WHERE status = 'Not paid') AS pending,
            COUNT(*) FILTER (WHERE status = 'Paid') AS paid,
            SUM(amount) FILTER (WHERE status = 'Not paid') AS amount_pending,
            SUM(amount) FILTER (WHERE status = 'Paid') AS amount_paid
        FROM invoices ${dateFilter};
      `;

      const summary = (await fastify.pg.query(invoiceSummaryQuery, params))
        .rows[0];

      return {
        totalInvoices: Number(summary.total),
        totalPaid: Number(summary.paid),
        totalPending: Number(summary.pending),
        amountPaid: summary.amount_paid,
        Arrears: summary.amount_pending,
      };
    },
  );

  fastify.get<{ Params: Params; Querystring: Query }>(
    "/api/v1.0/invoices/:invoiceId",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Fetch single invoice",
      },
      preHandler: [fastify.authenticate],
    },
    async (req, reply) => {
      const invoiceId = req.params.invoiceId;

      const invoiceQuery = `
        SELECT 
            i.id,
            i.uuid,
            i.amount AS amount_due,
            COALESCE(SUM(p.amount), 0) AS amount_paid,
            (i.amount - COALESCE(SUM(p.amount), 0)) AS balance,
            i.ref_number,
            i.status,
            i.created_at AS date,
            u.uuid AS user_id,
            u.phone_number AS user_phone,
            COALESCE(cp.business_name, CONCAT(ip.first_name, ' ', ip.last_name)) AS user_name,
            COALESCE(cp.email, ip.email) AS user_email
        FROM invoices i
        JOIN users u ON i.user_id = u.id
        LEFT JOIN individual_profiles ip ON ip.user_id = u.id
        LEFT JOIN corporate_profiles cp ON cp.user_id = u.id
        LEFT JOIN payments p ON p.invoice_id = i.id
        WHERE i.uuid = $1
        GROUP BY 
            i.id, 
            u.uuid,
            u.phone_number,
            ip.first_name,
            ip.last_name,
            cp.business_name,
            ip.email,
            cp.email;
      `;

      const copyrightsQuery = `
        SELECT 
            c.id,
            c.uuid,
            c.title,
            cc.name AS category,
            CASE 
                WHEN c.sub_category_id = 17 AND u.is_individual = true THEN 500 
                WHEN c.sub_category_id = 17 AND u.is_individual = false THEN 1000
                WHEN c.sub_category_id != 17 AND u.is_individual = true THEN 100 
                WHEN c.sub_category_id != 17 AND u.is_individual = false THEN 500
            END AS registration_fee
        FROM invoice_copyrights ic
        JOIN copyrights c ON c.id = ic.copyright_id
        JOIN copyright_categories cc ON cc.id = c.category_id
        JOIN users u ON u.id = c.applicant_id 
        WHERE ic.invoice_id = $1;
      `;

      const paymentsQuery = `
        SELECT 
            p.id,
            p.uuid,
            p.amount,
            p.payment_mode,
            p.created_at AS date,
            u.uuid AS user_id,
            u.phone_number AS user_phone,
            COALESCE(cp.business_name, CONCAT(ip.first_name, ' ', ip.last_name)) AS user_name,
            COALESCE(cp.email, ip.email) AS user_email
        FROM payments p
        JOIN users u ON p.user_id = u.id
        LEFT JOIN individual_profiles ip ON ip.user_id = u.id
        LEFT JOIN corporate_profiles cp ON cp.user_id = u.id
        WHERE invoice_id = $1
        ORDER BY p.created_at DESC;
      `;

      const invoices = (await fastify.pg.query(invoiceQuery, [invoiceId])).rows;

      if (!invoices.length) {
        reply.code(404).send({
          statusCode: 404,
          error: "Not Found",
          message: "Invoice with id not found",
        });
        return;
      }

      const invoice = invoices[0];
      const copyrights = (await fastify.pg.query(copyrightsQuery, [invoice.id]))
        .rows;
      const payments = (await fastify.pg.query(paymentsQuery, [invoice.id]))
        .rows;

      return {
        status: {
          code: 200,
          message: "Invoice fetched successfully",
        },
        data: {
          id: invoice.uuid,
          amountDue: invoice.amount_due,
          amountPaid: invoice.amount_paid,
          balance: invoice.balance,
          refNumber: invoice.ref_number,
          status: invoice.status,
          url: null,
          date: invoice.date,
          user: {
            id: invoice.user_id,
            name: invoice.user_name,
            email: invoice.user_email,
            phoneNumber: invoice.phone_number,
          },
          copyrights: copyrights.map((c: any) => ({
            id: c.uuid,
            title: c.title,
            category: c.category,
            registrationFee: c.registration_fee,
          })),
          payments: payments.map((p: any) => ({
            id: p.uuid,
            amount: p.amount,
            paymentMode: p.payment_mode,
            date: p.date,
            user: {
              id: p.user_id,
              name: p.user_name,
              email: p.user_email,
              phoneNumber: p.phone_number,
            },
          })),
        },
      };
    },
  );
});
