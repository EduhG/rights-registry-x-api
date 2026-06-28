import fp from "fastify-plugin";
import { CoreApiService } from "./core-api.service";

export default fp(async (fastify) => {
  const service = new CoreApiService(
    {
      coreApiUrl: `${process.env.NRR_API_URL}/api/v1.0`,
      authUrl: process.env.NRR_API_URL!,
      username: process.env.NRR_API_USERNAME!,
      password: process.env.NRR_API_PASSWORD!,
    },
    fastify.log,
  );

  // warm up token on startup
  await service.warmUp();

  fastify.decorate("coreApi", service);
});
