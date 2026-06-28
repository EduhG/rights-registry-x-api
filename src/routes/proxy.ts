import fp from "fastify-plugin";
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

interface ProxyParams {
  "*": string; // wildcard capture
}

export default fp(async (fastify: FastifyInstance) => {
  // Catch-all proxy route, handles any method
  fastify.route({
    method: ["GET", "POST", "PUT", "DELETE"],
    url: "/api/v1.0/*",
    schema: {
      description: "Forward request to upstream API",
      tags: ["Proxy"],
      security: [{ oauth2: ["openid"] }],
    },
    preHandler: [fastify.authenticate],
    handler: async (
      request: FastifyRequest<{ Params: ProxyParams }>,
      reply: FastifyReply,
    ) => {
      const path = request.params["*"] as string; // wildcard capture
      const upstreamUrl = `/api/v1.0/${path}`; // relative path for fastify.api

      try {
        // Prepare headers
        const headers = { ...request.headers };
        delete headers.host; // remove host to avoid conflicts
        delete headers["content-length"]; // Axios will calculate automatically

        const axiosResponse = await fastify.api.request({
          method: request.method,
          url: upstreamUrl,
          // headers,
          params: request.query, // query params
          data: request.body, // request body
          responseType: "json",
        });

        // Forward response to client
        reply
          .code(axiosResponse.status)
          //   .headers(axiosResponse.headers)
          .send(axiosResponse.data);
      } catch (err: any) {
        // Axios error
        if (err.response) {
          reply.code(err.response.status).send(err.response.data);
        } else {
          // Network / unexpected error
          reply
            .code(500)
            .send({ message: "Upstream error", error: err.message });
        }
      }
    },
  });
});
