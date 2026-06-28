import "fastify";
import { MongoClient, Db } from "mongodb";
import { JwtUser } from "./jwt";
import { AnalyticsService } from "@/modules/analytics/analytics.service";
import { IdentityService } from "@/modules/identity/identity.service";
import { AuditService } from "@/modules/audit/audit.service";
import { CoreApiService } from "@/modules/core-api/core-api.service";
import { WorkflowService } from "@/modules/workflow/workflow.service";

declare module "fastify" {
  interface FastifyRequest {
    user: JwtUser;
  }

  interface FastifyInstance {
    mongo: {
      client: MongoClient;
      db: Db;
    };
    // mongodb: MongoConnection;

    // coreApi: {
    //   approveCopyright(id: string): Promise<any>;
    //   rejectCopyright(id: string): Promise<any>;
    //   getCopyright(id: string): Promise<any>;
    //   getCopyrights(params?: any): Promise<any>;

    //   request<T = any>(config: {
    //     method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
    //     url: string;
    //     params?: any;
    //     data?: any;
    //     headers?: Record<string, string>;
    //   }): Promise<T>;
    // };

    coreApi: CoreApiService;

    workflow: WorkflowService;

    analyticsService: AnalyticsService;

    identityService: IdentityService;

    auditService: AuditService;

    iprs: {
      lookupPerson(governmentId: string): Promise<any>;
    };

    requirePermissions: (
      required: string[],
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}
