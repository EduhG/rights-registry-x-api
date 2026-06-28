import { FastifyInstance } from "fastify";
import { AuditEvent, AuditEventInput } from "./audit.types";
import { buildDiff } from "./audit.utils";
import { AuditRepository } from "./audit.repository";
import { AnalyticsEventType } from "../analytics/analytics.types";

const extractActorDetails = (event: any) => {
  if (!event) return;
  return {
    name: event?.actor?.name,
    email: event?.actor?.email,
  };
};

const extractActorFromCache = (actor: any) => {
  if (!actor) return;
  return {
    name: actor?.name,
    email: actor?.email,
  };
};

export class AuditService {
  constructor(
    private fastify: FastifyInstance,
    private repository: AuditRepository,
  ) {}

  async record(input: AuditEventInput) {
    const changes = buildDiff(input.before ?? {}, input.after ?? {});

    const event: AuditEvent = {
      entityType: input.entityType,
      entityId: input.entityId,
      action: input.action,
      actor: input.actor
        ? {
            id: input.actor.sub,
            username: input.actor.preferred_username,
            email: input.actor.email,
            name: input.actor.name,
          }
        : undefined,
      changes,
      metadata: input.metadata,
      createdAt: new Date(),
    };

    await this.repository.insert(event);
  }

  async history(entityType: string, entityId: string) {
    return this.repository.findByEntity(entityType, entityId);
  }

  async actorHistory(actorId: string) {
    return this.repository.findByActor(actorId);
  }

  async logCopyrightAction(
    copyright: any,
    user: any,
    action: "approve" | "archive" | "reject",
  ) {
    // const copyright = await this.fastify.coreApi.getCopyright(copyrightId);
    return this.repository.logCopyrightAction(copyright, user, action);
  }

  async enrichCopyrights<
    T extends {
      id?: string;
    },
  >(copyrights: T[]): Promise<Array<T & Partial<AuditEvent>>> {
    const ids = copyrights
      .filter((c): c is typeof c & { id: string } => !!c.id)
      .map((c) => c.id);
    const uniqueIds = [...new Set(ids)];
    const events = (
      await Promise.all(
        uniqueIds.map((id) =>
          this.repository.findLatestByEntity("copyright", id),
        ),
      )
    ).filter((e) => e !== null);

    const flattened = events.flat();
    const lookup = flattened.reduce<
      Record<string, Record<string, (typeof flattened)[number]>>
    >((acc, audit) => {
      if (!acc[audit.entityId]) {
        acc[audit.entityId] = {};
      }

      acc[audit.entityId][audit.action] = audit;

      return acc;
    }, {});

    const foundIds = new Set(Object.keys(lookup));
    const missingIds = uniqueIds.filter((id) => !foundIds.has(id));
    const cacheLookup = await this.enrichCopyrightsFromCache(missingIds);

    return copyrights.map((copyright: any) => {
      const event = copyright.id ? lookup[copyright.id] : undefined;
      const cached = copyright.id ? cacheLookup.get(copyright.id) : undefined;

      const actor = (action: AnalyticsEventType, cachedActor?: unknown) =>
        extractActorDetails(event?.[action]) ??
        extractActorFromCache(cachedActor) ??
        {};

      return {
        ...copyright,

        approvedBy: copyright.approved
          ? actor("COPYRIGHT_APPROVED", cached?.approvedBy)
          : {},

        rejectedBy: copyright.rejected
          ? actor("COPYRIGHT_REJECTED", cached?.rejectedBy)
          : {},

        archivedBy: actor("COPYRIGHT_ARCHIVED", cached?.archivedBy),
      };
    });
  }

  async enrichCopyrightsFromCache(copyrightIds: string[]) {
    const cachedCopyrights = (
      await Promise.all(
        copyrightIds.map((_id) => this.repository.findCopyrightById(_id)),
      )
    ).filter((c) => c !== null);

    const lookup = new Map(cachedCopyrights.map((c) => [c.id, c]));

    return lookup;

    // return copyrights.map((copyright) => {
    //   const cachedCopyright = copyright.id
    //     ? lookup.get(copyright.id)
    //     : undefined;

    //   return {
    //     // ...copyright,

    //     approvedBy: extractActorFromCache(cachedCopyright?.approvedBy) || {},
    //     archivedBy: extractActorFromCache(cachedCopyright?.archivedBy) || {},
    //     rejectedBy: extractActorFromCache(cachedCopyright?.rejectedBy) || {},
    //   };
    // });
  }
}
