import { Collection, Db } from "mongodb";
import { IdentityRecord } from "./identity.types";

export class IdentityRepository {
  private collection: Collection<IdentityRecord>;

  constructor(db: Db) {
    this.collection = db.collection<IdentityRecord>("iprs-requests");
  }

  async findByIdNumber(idNumber: string) {
    return this.collection.findOne({
      idNumber,
    });
  }

  async upsert(record: IdentityRecord) {
    console.log("Upserting identity record", { record });
    // await this.collection.updateOne(
    //   {
    //     idNumber: record.idNumber,
    //   },
    //   {
    //     $set: {
    //       ...record,
    //       updatedAt: new Date(),
    //     },
    //     $setOnInsert: {
    //       createdAt: new Date(),
    //     },
    //   },
    //   {
    //     upsert: true,
    //   },
    // );
  }

  async staleRecords(olderThanDays: number) {
    console.log("Fetching stale records older than", { olderThanDays });
    // const cutoff = new Date();

    // cutoff.setDate(cutoff.getDate() - olderThanDays);

    // return this.collection
    //   .find({
    //     updatedAt: {
    //       $lt: cutoff,
    //     },
    //   })
    //   .toArray();
  }
}
