import fp from "fastify-plugin";

import { AuditRepository } from "./audit.repository";
import { AuditService } from "./audit.service";

export default fp(
  async (fastify) => {
    const repository = new AuditRepository(fastify.mongo.db!);

    const service = new AuditService(fastify, repository);

    fastify.decorate("auditService", service);

    await repository.createIndex();

    fastify.log.info("Audit module initialized");
  },
  {
    name: "audit",
    dependencies: ["mongo"],
  },
);
