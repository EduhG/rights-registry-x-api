// plugins/db.ts
import fp from "fastify-plugin";
import postgres from "@fastify/postgres";

export default fp(async (fastify) => {
  await fastify.register(postgres, {
    connectionString: process.env.DATABASE_URL,
    ssl: {
      rejectUnauthorized: false,
    },
  });

  //   // inject repository
  //   const repo = new CopyrightRepository(fastify.pg);

  //   fastify.decorate("copyrightRepo", repo);
});
