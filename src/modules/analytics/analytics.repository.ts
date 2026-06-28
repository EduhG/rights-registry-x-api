import { Collection, Db } from "mongodb";
import { AnalyticsEvent } from "./analytics.types";

export class AnalyticsRepository {
  //   private collection: Collection<AnalyticsEvent>;

  constructor(db: Db) {
    // this.collection = db.collection<AnalyticsEvent>("nrr-analytics-events");
  }

  async insert(event: AnalyticsEvent) {
    console.log("Inserting analytics event", { event });
    // await this.collection.insertOne(event);
  }

  async registrationsByGender(startDate: Date, endDate: Date) {
    console.log("Fetching registrations by gender", { startDate, endDate });
    // return this.collection
    //   .aggregate([
    //     {
    //       $match: {
    //         eventType: "COPYRIGHT_CREATED",
    //         createdAt: {
    //           $gte: startDate,
    //           $lte: endDate,
    //         },
    //       },
    //     },
    //     {
    //       $group: {
    //         _id: "$owner.gender",
    //         count: { $sum: 1 },
    //       },
    //     },
    //   ])
    //   .toArray();
  }

  async registrationsByCounty(startDate: Date, endDate: Date) {
    console.log("Fetching registrations by county", { startDate, endDate });
    // return this.collection
    //   .aggregate([
    //     {
    //       $match: {
    //         eventType: "COPYRIGHT_CREATED",
    //         createdAt: {
    //           $gte: startDate,
    //           $lte: endDate,
    //         },
    //       },
    //     },
    //     {
    //       $group: {
    //         _id: "$owner.county",
    //         count: { $sum: 1 },
    //       },
    //     },
    //   ])
    //   .toArray();
  }

  async approvalsByCounty(startDate: Date, endDate: Date) {
    console.log("Fetching approvals by county", { startDate, endDate });
    // return this.collection
    //   .aggregate([
    //     {
    //       $match: {
    //         eventType: "COPYRIGHT_APPROVED",
    //         createdAt: {
    //           $gte: startDate,
    //           $lte: endDate,
    //         },
    //       },
    //     },
    //     {
    //       $group: {
    //         _id: "$owner.county",
    //         count: { $sum: 1 },
    //       },
    //     },
    //   ])
    //   .toArray();
  }
}
