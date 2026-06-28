import { FastifyInstance } from "fastify";
import { WorkflowOptions, WorkflowContext } from "./workflow.types";

export class WorkflowService {
  constructor(private fastify: FastifyInstance) {}

  async run<T>(options: WorkflowOptions<T>, ctx: WorkflowContext): Promise<T> {
    const beforeState: any = options.before
      ? await this.safe(options.before, ctx)
      : null;

    const result = await options.core(ctx);

    const afterState: any = options.after
      ? await this.safe(options.after, ctx)
      : null;

    const actor = ctx.request?.user;

    if (options.audit) {
      await this.fastify.auditService.record({
        entityType: ctx.entityType,
        entityId: ctx.entityId,

        action: options.audit.action,

        actor,

        before: beforeState,
        after: afterState,

        metadata: {
          requestId: ctx.request?.id,
        },
      });
    }

    if (options.analytics) {
      await this.fastify.analyticsService.record({
        eventType: options.analytics.eventType,

        entityType: ctx.entityType,
        entityId: ctx.entityId,

        actor,

        // ONLY RAW IDS — analytics resolves identity internally
        ownerGovernmentId: afterState?.ownerGovernmentId,
        applicantGovernmentId: afterState?.applicantGovernmentId,
      });
    }

    console.log({ result });

    return result;
  }

  private async safe<T>(
    fn: (ctx: WorkflowContext) => Promise<T>,
    ctx: WorkflowContext,
  ): Promise<T | null> {
    try {
      return await fn(ctx);
    } catch (err) {
      this.fastify.log.warn({
        msg: "Workflow side-effect failed",
        err,
      });
      return null;
    }
  }
}
