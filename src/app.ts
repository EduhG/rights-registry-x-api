import "dotenv/config";
import Fastify from "fastify";
import fastifyCors from "@fastify/cors";

import apiClientPlugin from "@/plugins/api-client";
import postgresPlugin from "@/plugins/postgres";
import mongodbPlugin from "@/plugins/mongodb";
import authPlugin from "@/plugins/auth";
import swaggerPlugin from "@/plugins/swagger";

import auditModule from "@/modules/audit";
import analyticsModule from "@/modules/analytics";
import identityModule from "@/modules/identity";
import coreApiModule from "@/modules/core-api";
import workflowModule from "@/modules/workflow";

import protectedRoutes from "@/routes/protected";
import copyrightRoutes from "@/routes/copyrights";
import ammendmentRoutes from "@/routes/ammendments";
import categoryRoutes from "@/routes/categories";
import dashboardRoutes from "@/routes/dashboard";
import invoiceRoutes from "@/routes/invoices";
import paymentRoutes from "@/routes/payments";
import commsRoutes from "@/routes/comms";
import userRoutes from "@/routes/users";
import proxyRoutes from "@/routes/proxy";

export default async function buildApp(worker: boolean = false) {
  const app = Fastify({ logger: true });

  await app.register(postgresPlugin);
  await app.register(mongodbPlugin);

  await app.register(authPlugin);
  await app.register(apiClientPlugin);
  await app.register(swaggerPlugin);

  await app.register(auditModule);
  await app.register(identityModule);
  await app.register(analyticsModule);
  await app.register(coreApiModule);
  await app.register(workflowModule);

  if (!worker) {
    await app.register(fastifyCors, {
      origin: ["*"], // Specific origins
      methods: ["*"], // Allowed HTTP methods
      allowedHeaders: ["*"], // Allowed request headers
      credentials: true, // Allow cookies/auth tokens to be sent with requests
    });

    //   await app.register(protectedRoutes);
    await app.register(copyrightRoutes);
    await app.register(ammendmentRoutes);
    await app.register(categoryRoutes);
    await app.register(dashboardRoutes);
    await app.register(invoiceRoutes);
    await app.register(paymentRoutes);
    await app.register(commsRoutes);
    await app.register(userRoutes);
    await app.register(proxyRoutes);

    //   app.get("/", async () => ({
    //     message: "Public endpoint",
    //   }));
  }

  return app;
}
