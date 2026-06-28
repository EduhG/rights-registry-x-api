import fp from "fastify-plugin";

import { IdentityRepository } from "./identity.repository";
import { IdentityService } from "./identity.service";

export default fp(
  async (fastify) => {
    const repository = new IdentityRepository(fastify.mongo.db!);

    const service = new IdentityService(repository);

    fastify.decorate("identityService", service);

    // await fastify.mongo.db!.collection("identity_cache").createIndex(
    //   {
    //     governmentId: 1,
    //   },
    //   {
    //     unique: true,
    //   },
    // );

    // await fastify.mongo.db!.collection("identity_cache").createIndex({
    //   updatedAt: 1,
    // });

    // fastify.decorate("iprs", {
    //   lookupPerson: async (governmentId: string) => {
    //     fastify.log.info(`Looking up person with government ID: ${governmentId}`);
    //     // const response = await client.get(`/persons/${governmentId}`);

    //     // return response.data;
    //   },
    // });

    fastify.log.info("Identity module initialized");
  },
  {
    name: "identity",
    dependencies: ["mongo"],
  },
);
