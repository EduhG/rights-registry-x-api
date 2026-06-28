// api-client.ts
import axios, { AxiosHeaders } from "axios";
import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { tokenService } from "@/utils/token-service";

export const apiClient = axios.create({
  baseURL: process.env.NRR_API_URL,
  timeout: 5000,
});

// Attach token to every request
apiClient.interceptors.request.use(async (config) => {
  const token = await tokenService.getToken();

  config.headers ??= new AxiosHeaders();
  config.headers.set("Authorization", `Bearer ${token}`);

  return config;
});

// Handle expired token (retry once)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const newToken = await tokenService.refreshToken();

      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      return apiClient(originalRequest);
    }

    return Promise.reject(error);
  },
);

declare module "fastify" {
  interface FastifyInstance {
    api: typeof apiClient;
  }
}

export default fp(async (fastify: FastifyInstance) => {
  fastify.decorate("api", apiClient);
});
