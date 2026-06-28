// import { FastifyRequest } from "fastify";

import { AnalyticsEventType } from "../analytics/analytics.types";

// export interface WorkflowActionContext {
//   request: FastifyRequest;
//   entityType: string;
//   entityId: string;
// }

// export interface WorkflowActionOptions<T = any> {
//   // call core API
//   core: (ctx: WorkflowActionContext) => Promise<T>;

//   // optional hooks
//   before?: (ctx: WorkflowActionContext) => Promise<any>;
//   after?: (ctx: WorkflowActionContext, result: T) => Promise<any>;

//   // audit config
//   audit?: {
//     action: string;
//     computeChanges?: (before: any, after: any) => any[];
//   };

//   // iprs enrichment requirement
//   iprs?: {
//     ownerField?: string;
//     applicantField?: string;
//   };

//   // analytics event
//   analytics?: (ctx: WorkflowActionContext, result: T) => Promise<any>;
// }

export interface WorkflowContext {
  request: any;

  entityType: string;
  entityId: string;
}

// export interface WorkflowOptions<T = any> {
//   core: (ctx: WorkflowContext) => Promise<T>;

//   audit?: {
//     action: string;
//   };

//   analytics?: {
//     eventType: AnalyticsEventType;
//   };
// }

export interface WorkflowOptions<T = any> {
  // CORE ACTION (business mutation)
  core: (ctx: WorkflowContext) => Promise<T>;

  // OPTIONAL: BEFORE STATE FETCHER
  before?: (ctx: WorkflowContext) => Promise<any>;

  // OPTIONAL: AFTER STATE FETCHER
  after?: (ctx: WorkflowContext) => Promise<any>;

  audit?: {
    action: string;
  };

  analytics?: {
    eventType: AnalyticsEventType;
  };
}

// export interface WorkflowOptions<Ctx extends WorkflowContext, T = any> {
//   core: (ctx: Ctx) => Promise<T>;

//   before?: (ctx: Ctx) => Promise<any>;
//   after?: (ctx: Ctx) => Promise<any>;

//   audit?: {
//     action: string;
//   };

//   analytics?: {
//     eventType: AnalyticsEventType;
//   };
// }
