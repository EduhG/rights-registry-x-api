import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { AnalyticsEventType } from "@/modules/analytics/analytics.types";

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
    "/api/v1.0/copyrights",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        tags: ["Copyrights"],
        description: "Fetch all copyrights",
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
            status: {
              type: "string",
              enum: ["approved", "pending", "rejected"],
            },
            fromDate: {
              type: "string",
              format: "date",
            },
            toDate: {
              type: "string",
              format: "date",
            },
            userId: {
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
        status,
        fromDate,
        toDate,
        userId,
      } = req.query as {
        page?: number;
        size?: number;
        status?: "approved" | "pending" | "rejected";
        fromDate?: string;
        toDate?: string;
        userId?: string;
      };

      let URL = `/copyrights/all`;
      if (status) URL = `/copyrights/all/${status}`;

      const response = await fastify.coreApi.request({
        method: "GET",
        url: `${URL}?page=${page}&size=${size}${userId ? "&userId=" + userId : ""}`,
      });

      const enrichedCopyrights = await fastify.auditService.enrichCopyrights(
        response.data?.data || [],
      );

      return {
        ...response.data,
        data: enrichedCopyrights,
      };
    },
  );

  fastify.get<{ Querystring: Query; Params: Params }>(
    "/api/v1.0/copyrights/:id/amendments",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Copyright Ammendments",
        tags: ["Copyrights"],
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
        req.params.id,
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
            c.uuid = $1
            AND cr.created_at >= COALESCE($2::timestamp, cr.created_at)
            AND cr.created_at <= COALESCE($3::timestamp, cr.created_at)
            AND cr.closed = COALESCE($4::boolean, cr.closed)
          ORDER BY cr.created_at DESC
          LIMIT $5
          OFFSET $6;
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

  fastify.get<{ Querystring: Query; Params: Params }>(
    "/api/v1.0/copyrights/:id/disputes",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Copyright Disputes",
        tags: ["Copyrights"],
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
            resolved: {
              type: "boolean",
              description: "",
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
      const { startDate, endDate, resolved, page = 1, size = 20 } = req.query;
      const limitNum = Number(size);
      const pageNum = Number(page);
      const offset = (pageNum - 1) * limitNum;

      const params = [
        req.params.id,
        startDate || null,
        endDate || null,
        resolved === undefined ? null : resolved,
        limitNum,
        offset,
      ];

      const result = await fastify.pg.query(
        `
          SELECT
            cd.uuid AS id,
            cd.notes,
            cd.status,
            cd.resolved,
            cd.resolved_on,
            cd.resolved_by_name,
            cd.resolved_by_email,
            cd.created_at,
            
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

          FROM "copyright-disputes" cd
          LEFT JOIN individual_profiles ip ON ip.user_id = cd.user_id
          LEFT JOIN corporate_profiles cp ON cp.user_id = cd.user_id
          LEFT JOIN users u ON u.id = cd.user_id
          LEFT JOIN copyrights c ON c.id = cd.copyright_id
          LEFT JOIN copyright_categories cc ON c.category_id = cc.id
          LEFT JOIN copyright_sub_categories csc ON c.sub_category_id = csc.id
          WHERE
            c.uuid = $1
            AND cd.created_at >= COALESCE($2::timestamp, cd.created_at)
            AND cd.created_at <= COALESCE($3::timestamp, cd.created_at)
            AND cd.resolved = COALESCE($4::boolean, cd.resolved)
          ORDER BY cd.created_at DESC
          LIMIT $5
          OFFSET $6;
        `,
        params,
      );

      const baseS3Url = `https://registry-certificates.s3.eu-west-2.amazonaws.com`;

      return result.rows.map((r: any) => ({
        id: r.id,
        notes: r.notes,
        user: {
          id: r.user_id,
          name: r.user_name,
          email: r.user_email,
          phoneNumber: r.user_phone,
        },
        status: r.status,
        isResolved: r.resolved,
        resolvedOn: r.resolved_on,
        resolvedBy: {
          name: r.resolved_by_name,
          email: r.resolved_by_email,
        },
        createdAt: r.created_at,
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
      }));
    },
  );

  fastify.get(
    "/api/v1.0/copyrights/:id",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        tags: ["Copyrights"],
        description: "Copyright By Id",
      },
      preHandler: [fastify.authenticate],
    },
    async (req: any) => {
      const copyrights: any = await fastify.coreApi.getCopyright(req.params.id);
      const enrichedCopyrights =
        await fastify.auditService.enrichCopyrights(copyrights);
      return enrichedCopyrights;
    },
  );

  fastify.put(
    "/api/v1.0/copyrights/:id/approve",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        tags: ["Copyrights"],
        description: "Approve Copyright",
      },
      preHandler: [fastify.authenticate],
    },
    async (req: any) => {
      return await fastify.workflow.run(
        {
          core: async (ctx) =>
            await fastify.coreApi.approveCopyright(ctx.entityId),
          before: async (ctx) => fastify.coreApi.getCopyright(ctx.entityId),
          after: async (ctx) => fastify.coreApi.getCopyright(ctx.entityId),

          audit: {
            action: "COPYRIGHT_APPROVED",
          },

          analytics: {
            eventType: "COPYRIGHT_APPROVED",
          },
        },
        {
          request: req,
          entityType: "copyright",
          entityId: req.params.id,
        },
      );
    },
  );

  fastify.put(
    "/api/v1.0/copyrights/:id/reject",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        tags: ["Copyrights"],
        description: "Reject Copyright",
        body: {
          type: "object",
          required: ["reason"],
          properties: {
            reason: { type: "string", minimum: 0 },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req: any) => {
      return await fastify.workflow.run(
        {
          core: async (ctx) =>
            await fastify.coreApi.rejectCopyright(
              ctx.entityId,
              req.body.reason,
            ),
          before: async (ctx) => fastify.coreApi.getCopyright(ctx.entityId),
          after: async (ctx) => fastify.coreApi.getCopyright(ctx.entityId),

          audit: {
            action: "COPYRIGHT_REJECTED",
          },

          analytics: {
            eventType: "COPYRIGHT_REJECTED",
          },
        },
        {
          request: req,
          entityType: "copyright",
          entityId: req.params.id,
        },
      );
    },
  );

  fastify.delete(
    "/api/v1.0/copyrights/:id/archive",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        tags: ["Copyrights"],
        description: "Archive Copyright",
      },
      preHandler: [fastify.authenticate],
    },
    async (req: any) => {
      return await fastify.workflow.run(
        {
          core: async (ctx) =>
            await fastify.coreApi.archiveCopyright(ctx.entityId),
          before: async (ctx) => fastify.coreApi.getCopyright(ctx.entityId),
          after: async (ctx) => {
            const copyright = await fastify.coreApi.getCopyright(ctx.entityId);
            const user = req.user; // Assuming user info is available in the request
            await fastify.auditService.logCopyrightAction(
              copyright as any,
              user,
              "archive",
            );
            return copyright;
          },

          audit: {
            action: "COPYRIGHT_ARCHIVED",
          },

          analytics: {
            eventType: "COPYRIGHT_ARCHIVED",
          },
        },
        {
          request: req,
          entityType: "copyright",
          entityId: req.params.id,
        },
      );
    },
  );
});
