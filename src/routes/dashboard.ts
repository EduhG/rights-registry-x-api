import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";

type Query = {
  startDate?: string; // ISO string
  endDate?: string;
  groupBy?: string;
};

export default fp(async (fastify: FastifyInstance) => {
  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/dashboard/stats",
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
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      // Optional date filter (reusable)
      const dateFilter =
        start && end ? `WHERE created_at BETWEEN $1 AND $2` : "";

      const params = start && end ? [start, end] : [];

      // Run queries in parallel
      const [copyrightsResult, usersResult, categoriesResult] =
        await Promise.all([
          fastify.pg.query(
            `SELECT
            COUNT(*) FILTER (WHERE approved) AS approved,
            COUNT(*) FILTER (WHERE NOT approved AND NOT rejected) AS pending,
            COUNT(*) FILTER (WHERE rejected) AS rejected
          FROM copyrights ${dateFilter};
          `,
            params,
          ),
          fastify.pg.query(
            `SELECT COUNT(*) AS total FROM users ${dateFilter};`,
            params,
          ),
          fastify.pg.query(
            `
          SELECT
            cat.uuid AS id,
            cat.name AS category,
            COUNT(*) AS count
          FROM copyrights c 
          JOIN copyright_categories cat
            ON cat.id = c.category_id
          WHERE ($1::timestamp IS NULL OR c.created_at >= $1)
            AND ($2::timestamp IS NULL OR c.created_at <= $2)
          GROUP BY cat.uuid, cat.name
          ORDER BY count DESC;
        `,
            [start, end],
          ),
        ]);

      const copyrights = copyrightsResult.rows[0];
      const users = usersResult.rows[0];
      const categories = categoriesResult.rows;

      const total = categories.reduce(
        (sum: number, row: any) => sum + Number(row.count),
        0,
      );

      return {
        data: {
          rows: {
            copyrightsIssued: Number(copyrights.approved),
            copyrightsPending: Number(copyrights.pending),
            copyrightsRejected: Number(copyrights.rejected),
            rightsHolders: Number(users.total),
            // nrrSiteVisitors: 0, // TODO: replace with actual source
            systemUsers: 1,
            copyrightsByCategory: categories.map((c: any) => ({
              id: c.id,
              category: c.category,
              count: Number(c.count),
              value:
                total > 0
                  ? Number(((Number(c.count) / total) * 100).toFixed(1))
                  : 0,
            })),
          },
        },
      };
    },
  );

  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/dashboard/charts",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Dashboard Charts",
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
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      // Optional date filter (reusable)
      const dateFilter =
        start && end ? `WHERE created_at BETWEEN $1 AND $2` : "";

      const params = start && end ? [start, end] : [];

      const [rightsResult, copyrightsResult] = await Promise.all([
        // Rightsholders
        fastify.pg.query(`
          SELECT 'Author/Composers' AS name, COUNT(*) AS count FROM authors
          UNION ALL
            SELECT 'Producers', COUNT(*) FROM producers
          UNION ALL
            SELECT 'Performers', COUNT(*) FROM performers
          UNION ALL
            SELECT 'Publishers', COUNT(*) FROM publishers;
        `),

        // Copyright aggregations
        fastify.pg.query(
          `
          WITH base AS (
            SELECT
              c.language,
              c.genre,
              sc.name AS type
            FROM copyrights c
            LEFT JOIN copyright_sub_categories sc 
              ON sc.id = c.sub_category_id
            ${dateFilter}
          ),

          -- grouped counts
          type_counts AS (
            SELECT type AS name, COUNT(*) AS count FROM base GROUP BY type
          ),
          language_counts AS (
            SELECT language AS name, COUNT(*) AS count FROM base GROUP BY language
          ),
          genre_counts AS (
            SELECT genre AS name, COUNT(*) AS count FROM base GROUP BY genre
          ),

          -- totals
          totals AS (
            SELECT
              (SELECT SUM(count) FROM type_counts) AS type_total,
              (SELECT SUM(count) FROM language_counts) AS language_total,
              (SELECT SUM(count) FROM genre_counts) AS genre_total
          )

          SELECT
            'type' AS group_type,
            name,
            count,
            ROUND((count * 100.0 / type_total), 1) AS value
          FROM type_counts, totals

          UNION ALL

          SELECT
            'language',
            name,
            count,
            ROUND((count * 100.0 / language_total), 1)
          FROM language_counts, totals

          UNION ALL

          SELECT
            'genre',
            name,
            count,
            ROUND((count * 100.0 / genre_total), 1)
          FROM genre_counts, totals;
        `,
          params,
        ),
      ]);

      // ---- Transform Rightsholders
      const rightsholdersTotal = rightsResult.rows.reduce(
        (sum: number, r: any) => sum + Number(r.count),
        0,
      );

      const rightsholdersbyType = rightsResult.rows.map((r: any) => ({
        name: r.name,
        count: Number(r.count),
        value: rightsholdersTotal
          ? Number(((r.count / rightsholdersTotal) * 100).toFixed(1))
          : 0,
      }));

      // ---- Transform Copyrights
      const copyrightsByType = [];
      const copyrightsByLanguage = [];
      const copyrightsByGenre = [];

      for (const row of copyrightsResult.rows) {
        const item = {
          name: row.name || "Other",
          count: Number(row.count),
          value: Number(row.value),
        };

        if (row.group_type === "type") copyrightsByType.push(item);
        if (row.group_type === "language") copyrightsByLanguage.push(item);
        if (row.group_type === "genre") copyrightsByGenre.push(item);
      }

      return {
        data: {
          rightsholdersbyType,
          copyrightsByType,
          copyrightsByLanguage,
          copyrightsByGenre,
        },
      };
    },
  );

  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/dashboard/trends",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Dashboard Trends",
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
            groupBy: {
              type: "string",
              enum: ["day", "month"],
            },
          },
        },
      },
      preHandler: [fastify.authenticate],
    },
    async (req) => {
      // Extract query params
      let {
        startDate,
        endDate,
        groupBy = "day",
      } = req.query as {
        startDate?: string;
        endDate?: string;
        groupBy?: "day" | "month";
      };

      const now = new Date();

      // Default ranges
      if (!startDate && !endDate) {
        if (groupBy === "month") {
          startDate = new Date(
            now.getFullYear(),
            now.getMonth() - 11,
            1,
          ).toISOString();
          endDate = now.toISOString();
        } else {
          startDate = new Date(
            now.getTime() - 30 * 24 * 60 * 60 * 1000,
          ).toISOString();
          endDate = now.toISOString();
        }
      }

      const trunc = groupBy === "month" ? "month" : "day";
      const dateFormat = groupBy === "month" ? "Mon YYYY" : "DD Mon";

      // Query copyrights and rights holders in parallel
      const [copyrightRows, rightsRows] = await Promise.all([
        fastify.pg.query(
          `
          WITH series AS (
            SELECT generate_series($1::date, $2::date, '${trunc === "month" ? "1 month" : "1 day"}'::interval) AS d
          ),
          counts AS (
            SELECT DATE_TRUNC('${trunc}', created_at) AS d,
                  COUNT(*) FILTER (WHERE approved) AS issued,
                  COUNT(*) FILTER (WHERE NOT approved AND NOT rejected) AS pending,
                  COUNT(*) FILTER (WHERE rejected) AS rejected
            FROM copyrights
            WHERE created_at BETWEEN $1 AND $2
            GROUP BY DATE_TRUNC('${trunc}', created_at)
          )
          SELECT TO_CHAR(s.d, '${dateFormat}') AS date,
                COALESCE(c.issued,0) AS issued,
                COALESCE(c.pending,0) AS pending,
                COALESCE(c.rejected,0) AS rejected
          FROM series s
          LEFT JOIN counts c ON s.d = c.d
          ORDER BY s.d;
          `,
          [startDate, endDate],
        ),
        fastify.pg.query(
          `
          WITH series AS (
            SELECT generate_series($1::date, $2::date, '${trunc === "month" ? "1 month" : "1 day"}'::interval) AS d
          ),
          counts AS (
            SELECT DATE_TRUNC('${trunc}', created_at) AS d,
                  COUNT(*) AS value
            FROM users
            WHERE created_at BETWEEN $1 AND $2
            GROUP BY DATE_TRUNC('${trunc}', created_at)
          )
          SELECT TO_CHAR(s.d, '${dateFormat}') AS date,
                COALESCE(c.value,0) AS value
          FROM series s
          LEFT JOIN counts c ON s.d = c.d
          ORDER BY s.d;
          `,
          [startDate, endDate],
        ),
      ]);

      return {
        data: {
          copyrightStatusTrend: copyrightRows.rows.map((r: any) => ({
            date: r.date,
            issued: Number(r.issued),
            pending: Number(r.pending),
            rejected: Number(r.rejected),
          })),
          rightsHoldersDaily: rightsRows.rows.map((r: any) => ({
            date: r.date,
            value: Number(r.value),
          })),
        },
      };
    },
  );

  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/dashboard/amendments",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Amendments Stats",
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
    async (req) => {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      // Optional date filter (reusable)
      const dateFilter =
        start && end ? `WHERE created_at BETWEEN $1 AND $2` : "";

      const params = start && end ? [start, end] : [];

      return {
        data: {
          amendmentStatus: [
            { name: "Approved", value: 51 },
            { name: "Pending", value: 31 },
            // { name: "Declined", value: 17 },
          ],
          amendmentTypes: [
            { name: "Update Title", value: 17 },
            { name: "Change Owners", value: 17 },
            { name: "Change Category", value: 17 },
            { name: "Fix Metadata", value: 17 },
            { name: "Replace Files", value: 14 },
            { name: "Update Production Details", value: 17 },
          ],
        },
      };

      // Run queries in parallel
      const [copyrightsResult, usersResult] = await Promise.all([
        fastify.pg.query(
          `SELECT
            COUNT(*) FILTER (WHERE approved) AS approved,
            COUNT(*) FILTER (WHERE NOT approved AND NOT rejected) AS pending,
            COUNT(*) FILTER (WHERE rejected) AS rejected
          FROM copyrights ${dateFilter};
          `,
          params,
        ),
        fastify.pg.query(
          `SELECT COUNT(*) AS total FROM users ${dateFilter};`,
          params,
        ),
      ]);

      const copyrights = copyrightsResult.rows[0];
      const users = usersResult.rows[0];

      return {
        data: {
          rows: {
            copyrightsIssued: Number(copyrights.approved),
            copyrightsPending: Number(copyrights.pending),
            copyrightsRejected: Number(copyrights.rejected),
            rightsHolders: Number(users.total),
            // nrrSiteVisitors: 0, // TODO: replace with actual source
            systemUsers: 1,
          },
        },
      };
    },
  );

  fastify.get<{ Querystring: Query }>(
    "/api/v1.0/dashboard/users",
    {
      schema: {
        security: [{ oauth2: ["openid"] }],
        description: "Users Stats",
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
    async (req) => {
      const { startDate, endDate } = req.query;

      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      // Optional date filter (reusable)
      const dateFilter =
        start && end ? `WHERE created_at BETWEEN $1 AND $2` : "";

      const params = start && end ? [start, end] : [];

      return {
        data: {
          userStatus: [
            { name: "Total", value: 51 },
            { name: "Active", value: 51 },
            { name: "Individual", value: 31 },
            { name: "Corporate", value: 17 },
          ],
        },
      };

      // Run queries in parallel
      const [copyrightsResult, usersResult] = await Promise.all([
        fastify.pg.query(
          `SELECT
            COUNT(*) FILTER (WHERE approved) AS approved,
            COUNT(*) FILTER (WHERE NOT approved AND NOT rejected) AS pending,
            COUNT(*) FILTER (WHERE rejected) AS rejected
          FROM copyrights ${dateFilter};
          `,
          params,
        ),
        fastify.pg.query(
          `SELECT COUNT(*) AS total FROM users ${dateFilter};`,
          params,
        ),
      ]);

      const copyrights = copyrightsResult.rows[0];
      const users = usersResult.rows[0];

      return {
        data: {
          rows: {
            copyrightsIssued: Number(copyrights.approved),
            copyrightsPending: Number(copyrights.pending),
            copyrightsRejected: Number(copyrights.rejected),
            rightsHolders: Number(users.total),
            // nrrSiteVisitors: 0, // TODO: replace with actual source
            systemUsers: 1,
          },
        },
      };
    },
  );
});
