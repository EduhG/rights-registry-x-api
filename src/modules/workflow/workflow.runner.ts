// import { FastifyInstance } from "fastify";
// import { WorkflowActionOptions, WorkflowActionContext } from "./workflow.types";

// export class WorkflowRunner {
//   constructor(private app: FastifyInstance) {}

//   async run<T>(options: WorkflowActionOptions<T>, ctx: WorkflowActionContext) {
//     // -----------------------
//     // 1. BEFORE HOOK
//     // -----------------------
//     await options.before?.(ctx);

//     // -----------------------
//     // 2. CORE API CALL
//     // -----------------------
//     const beforeState = await this.safeGetBefore(ctx);

//     const result = await options.core(ctx);

//     // -----------------------
//     // 3. AUDIT
//     // -----------------------
//     if (options.audit) {
//       this.app.log.info(
//         `Recording audit for ${ctx.entityType} ${ctx.entityId} action ${options.audit.action}`,
//       );
//       //   await this.app.auditService.record({
//       //     entityType: ctx.entityType,
//       //     entityId: ctx.entityId,

//       //     action: options.audit.action,

//       //     actor: ctx.request.user,

//       //     changes: options.audit.computeChanges
//       //       ? options.audit.computeChanges(beforeState, result)
//       //       : [],

//       //     createdAt: new Date(),
//       //   });
//     }

//     // -----------------------
//     // 4. IPRS ENRICHMENT (optional)
//     // -----------------------
//     if (options.iprs) {
//       await this.enrichIdentity(result, options.iprs);
//     }

//     // -----------------------
//     // 5. ANALYTICS (optional)
//     // -----------------------
//     // if (options.analytics) {
//     //   await options.analytics(ctx, result);
//     // }

//     if (options.analytics) {
//         this.app.log.info(
//           `Recording analytics for ${ctx.entityType} ${ctx.entityId} event ${options.analytics.eventType}`,
//         );
//         // await this.app.analyticsService.record({
//         //     eventType: options.analytics.eventType,

//         //     entityType: ctx.entityType,
//         //     entityId: ctx.entityId,

//         //     actor: ctx.request.user,

//         //     ownerGovernmentId:
//         //     result.data.ownerGovernmentId,

//         //     applicantGovernmentId:
//         //     result.data.applicantGovernmentId,
//         // });
//     }

//     // -----------------------
//     // 6. AFTER HOOK
//     // -----------------------
//     await options.after?.(ctx, result);

//     return result;
//   }

//   // -----------------------
//   // helper: fetch before state
//   // -----------------------
//   private async safeGetBefore(ctx: WorkflowActionContext) {
//     try {
//       return await this.app.coreApi.getCopyright(ctx.entityId);
//     } catch {
//       return null;
//     }
//   }

//   // -----------------------
//   // identity enrichment helper
//   // -----------------------
//   private async enrichIdentity(result: any, config: any) {
//     this.app.log.info(
//       `Enriching identity for ${config.ownerField} and ${config.applicantField}`,
//     );
//     // const enrich = async (govId: string) =>
//     //   this.app.identityService.resolve(govId);

//     // if (config.ownerField && result?.[config.ownerField]) {
//     //   result.ownerIdentity = await enrich(result[config.ownerField]);
//     // }

//     // if (config.applicantField && result?.[config.applicantField]) {
//     //   result.applicantIdentity = await enrich(result[config.applicantField]);
//     // }
//   }
// }
