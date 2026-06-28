// src/plugins/db.ts
import fp from "fastify-plugin";
import mongoose from "mongoose";
import { FastifyInstance } from "fastify";

// Define the interface for the plugin options
export interface DbPluginOptions {
  uri: string;
}

// Use declaration merging to add 'db' property to FastifyInstance
declare module "fastify" {
  interface FastifyInstance {
    db: {
      models: {
        // We will add models here later
      };
    };
  }
}

const connectDB = async (
  fastify: FastifyInstance,
  options: DbPluginOptions,
) => {
  try {
    await mongoose.connect(options.uri);
    fastify.log.info("MongoDB connected successfully");

    fastify.decorate("db", {
      models: {
        // Models will be added here
      },
    });
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
};

export default fp(connectDB);
