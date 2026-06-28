import { Collection, Db } from "mongodb";
import { AuditEvent } from "./audit.types";

export class AuditRepository {
  private collection: Collection<AuditEvent>;
  private copyrightCollection: Collection<any>;

  constructor(db: Db) {
    this.collection = db.collection<AuditEvent>("nrr-audit-events");
    this.copyrightCollection = db.collection<any>("nrr-copyrights");
  }

  async createIndex() {
    await this.collection.createIndex({
      entityType: 1,
      entityId: 1,
      createdAt: -1,
    });

    await this.collection.createIndex({
      "actor.id": 1,
      createdAt: -1,
    });

    await this.collection.createIndex({
      action: 1,
      createdAt: -1,
    });
  }

  async insert(event: AuditEvent) {
    try {
      console.log("Inserting audit event", JSON.stringify(event, null, 2));
      await this.collection.insertOne(event);
    } catch (error) {
      console.log("Error inserting audit event", { error, event });
      throw error;
    }
  }

  async findByEntity(entityType: string, entityId: string) {
    console.log("Finding audit events for", { entityType, entityId });
    return this.collection
      .find({
        entityType,
        entityId,
      })
      .sort({
        createdAt: -1,
      })
      .toArray();
  }

  async findLatestByEntity(entityType: string, entityId: string) {
    const events = await this.collection
      .aggregate([
        {
          $match: {
            entityType,
            entityId,
          },
        },
        {
          $sort: {
            createdAt: -1,
          },
        },
        {
          $group: {
            _id: "$action",
            event: {
              $first: "$$ROOT",
            },
          },
        },
      ])
      .toArray();

    return events.map((e) => e.event);
  }

  async findByActor(actorId: string) {
    console.log("Finding audit events for actor", { actorId });
    return this.collection
      .find({
        "actor.id": actorId,
      })
      .sort({
        createdAt: -1,
      })
      .toArray();
  }

  async findCopyrightById(copyrightId: string) {
    return this.copyrightCollection.findOne({
      id: copyrightId,
    });
  }

  async logCopyrightAction<
    T extends {
      id?: string;
      approvedBy?: any;
      archivedBy?: any;
      rejectedBy?: any;
    },
  >(
    copyright: T,
    user: any,
    action: "approve" | "archive" | "reject",
  ): Promise<T> {
    // upsert cached copyrights collection by adding user to action, i.e approvedBy, archivedBy, rejectedBy
    const update: any = { ...copyright };
    if (action === "approve") {
      update.approvedBy = user;
    } else if (action === "archive") {
      update.archivedBy = user;
    } else if (action === "reject") {
      update.rejectedBy = user;
    }

    // upsert the copyright document in the cached collection as it may not exist yet
    await this.copyrightCollection.updateOne(
      { id: copyright.id },
      { $set: update },
      { upsert: true },
    );

    return {
      ...copyright,
      approvedBy: action === "approve" ? user : copyright.approvedBy,
      archivedBy: action === "archive" ? user : copyright.archivedBy,
      rejectedBy: action === "reject" ? user : copyright.rejectedBy,
    };
  }
}
