import { FastifyInstance } from "fastify";

let running = false;

export async function runEnrichUsersJob(fastify: FastifyInstance) {
  if (running) {
    fastify.log.info("Enrich users job is already running");
    return;
  }

  running = true;
  // const users = await fastify.pg.query(`
  //   SELECT
  //     u.uuid AS user_id,
  //     u.phone_number AS phone_number,
  //     COALESCE(cp.reg_number, ip.id_number) AS id_number,
  //     COALESCE(cp.business_name, CONCAT(ip.first_name, ' ', ip.last_name)) AS full_name,
  //     COALESCE(cp.email, ip.email) AS email,
  //     CASE
  //       WHEN cp.id IS NOT NULL THEN false ELSE true
  //     END AS is_individual
  //   FROM users u
  //   LEFT JOIN individual_profiles ip ON ip.user_id = u.id
  //   LEFT JOIN corporate_profiles cp ON cp.user_id = u.id
  //   WHERE u.created_at >= CURRENT_DATE - INTERVAL '1 day'
  //   AND u.created_at < CURRENT_DATE
  //   ORDER BY u.created_at ASC;
  // `);

  const usersQuery = `
    SELECT
      u.uuid AS user_id,
      u.phone_number,
      COALESCE(cp.reg_number, ip.id_number) AS id_number,
      COALESCE(cp.business_name, CONCAT(ip.first_name, ' ', ip.last_name)) AS full_name,
      COALESCE(cp.email, ip.email) AS email,
      CASE WHEN cp.id IS NOT NULL THEN false ELSE true END AS is_individual
    FROM users u
    LEFT JOIN individual_profiles ip ON ip.user_id = u.id
    LEFT JOIN corporate_profiles cp ON cp.user_id = u.id
    ORDER BY u.created_at ASC
    LIMIT 10;
  `;

  const result = await fastify.pg.query(usersQuery);
  const users = result.rows;

  fastify.log.info(`Enriching ${users.length} users`);

  await new Promise((r) => setTimeout(r, 3 * 60 * 1000));

  fastify.log.info("Enrich users completed");

  running = false;
}
