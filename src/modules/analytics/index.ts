import fp from "fastify-plugin";

import { AnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";

export default fp(
  async (fastify) => {
    const repository = new AnalyticsRepository(fastify.mongo.db!);

    const service = new AnalyticsService(fastify, repository);

    fastify.decorate("analyticsService", service);

    // await repository["collection"].createIndex({
    //   eventType: 1,
    //   createdAt: -1,
    // });

    // await repository["collection"].createIndex({
    //   entityType: 1,
    //   entityId: 1,
    // });

    // await repository["collection"].createIndex({
    //   "owner.gender": 1,
    // });

    // await repository["collection"].createIndex({
    //   "owner.county": 1,
    // });

    fastify.log.info("Analytics module initialized");
  },
  {
    name: "analytics",
  },
);
