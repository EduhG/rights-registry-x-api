import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

type Query = {
  startDate?: string; // ISO string
  endDate?: string;
  closed?: string;
  page?: number;
  size?: number;
};

export default fp(async (fastify: FastifyInstance) => {
  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/copyrights/change-requests",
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
            closed: {
              type: "boolean",
              description: "",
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
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const { startDate, endDate, closed, page = 1, size = 20 } = req.query;
      const limitNum = Number(size);
      const pageNum = Number(page);
      const offset = (pageNum - 1) * limitNum;

      const params = [
        startDate || null,
        endDate || null,
        closed === undefined ? null : closed,
        limitNum,
        offset,
      ];

      const result = await fastify.pg.query(
        `
          SELECT
            cr.uuid AS id,
            cr.request_type,
            cr.created_at,
            cr.closed,
            c.id AS copyright_id,
            c.uuid AS copyright_uuid,
            c.title AS copyright_title,
            c.approved AS copyright_approved,
            c.rejected AS copyright_rejected,
            c.created_at AS copyright_created_at,
            cc.name AS copyright_category,
            csc.name AS copyright_sub_category,

            u.uuid AS user_id,
            u.phone_number AS user_phone,

            -- unified applicant fields
            CASE 
                WHEN ip.user_id IS NOT NULL THEN ip.email
                WHEN cp.user_id IS NOT NULL THEN cp.email
            END AS user_email,

            CASE
                WHEN ip.user_id IS NOT NULL THEN CONCAT(ip.first_name, ' ', ip.last_name)
                WHEN cp.user_id IS NOT NULL THEN cp.business_name
            END AS user_name

          FROM "change-requests" cr
          LEFT JOIN individual_profiles ip ON ip.user_id = cr.user_id
          LEFT JOIN corporate_profiles cp ON cp.user_id = cr.user_id
          LEFT JOIN users u ON u.id = cr.user_id
          LEFT JOIN copyrights c ON c.id = cr.copyright_id
          LEFT JOIN copyright_categories cc ON c.category_id = cc.id
          LEFT JOIN copyright_sub_categories csc ON c.sub_category_id = csc.id
          WHERE
            cr.created_at >= COALESCE($1::timestamp, cr.created_at)
            AND cr.created_at <= COALESCE($2::timestamp, cr.created_at)
            AND cr.closed = COALESCE($3::boolean, cr.closed)
          ORDER BY cr.created_at DESC
          LIMIT $4
          OFFSET $5;
        `,
        params,
      );

      const baseS3Url = `https://registry-certificates.s3.eu-west-2.amazonaws.com`;

      return result.rows.map((r: any) => ({
        requestType: r.request_type,
        id: r.id,
        createdAt: r.created_at,
        closed: r.closed,
        copyright: {
          id: r.copyright_uuid,
          title: r.copyright_title,
          ref: `RZ${("00000" + r.copyright_id).slice(-5)}`,
          approved: r.copyright_approved,
          rejected: r.copyright_rejected,
          certificateUrl: r.copyright_approved
            ? `${baseS3Url}/certificates/${r.copyright_uuid}.pdf`
            : null,
          category: r.copyright_category,
          subCategory: r.copyright_sub_category,
          createdAt: r.copyright_created_at,
        },
        applicant: {
          id: r.user_id,
          name: r.user_name,
          email: r.user_email,
          phoneNumber: r.user_phone,
        },
      }));
    },
  );
});
