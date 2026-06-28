import { FastifyInstance } from "fastify";
import { AnalyticsEventInput, AnalyticsEvent } from "./analytics.types";

export class AnalyticsService {
  constructor(
    private fastify: FastifyInstance,
    private repository: any,
  ) {}

  async record(input: AnalyticsEventInput): Promise<void> {
    this.fastify.log.info(
      `Recording analytics event ${input.eventType} for ${input.entityType} ${input.entityId}`,
    );

    // const event: AnalyticsEvent = {
    //   eventType: input.eventType,
    //   entityType: input.entityType,
    //   entityId: input.entityId
    //   metadata: input.metadata,
    //   createdAt: new Date(),
    // };

    // await this.repository.insert(event);
  }

  async registrationsByGender(startDate: Date, endDate: Date) {
    return this.repository.registrationsByGender(startDate, endDate);
  }

  async registrationsByCounty(startDate: Date, endDate: Date) {
    return this.repository.registrationsByCounty(startDate, endDate);
  }

  async approvalsByCounty(startDate: Date, endDate: Date) {
    return this.repository.approvalsByCounty(startDate, endDate);
  }
}
