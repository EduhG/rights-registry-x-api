// export enum AnalyticsEventType {
//   COPYRIGHT_APPROVED = "COPYRIGHT_APPROVED",
//   COPYRIGHT_REJECTED = "COPYRIGHT_REJECTED",
//   COPYRIGHT_UPDATED = "COPYRIGHT_UPDATED",
// }

export type AnalyticsEventType =
  | "COPYRIGHT_APPROVED"
  | "COPYRIGHT_REJECTED"
  | "COPYRIGHT_ARCHIVED"
  | "COPYRIGHT_TITLE_UPDATED"
  | "COPYRIGHT_CATEGORY_UPDATED"
  | "COPYRIGHT_OWNERS_UPDATED"
  | "AMMENDMENT_APPROVED"
  | "AMMENDMENT_REJECTED"
  | "PHONE_NUMBER_APPROVED";

export interface AnalyticsEventInput {
  eventType: AnalyticsEventType;

  entityType: string;
  entityId: string;

  actor?: {
    sub: string;
    email?: string;
    preferred_username?: string;
    name?: string;
  };

  ownerGovernmentId?: string;
  applicantGovernmentId?: string;

  metadata?: Record<string, any>;
}

export interface AnalyticsEvent {
  eventType: AnalyticsEventType;

  entityType: string;
  entityId: string;

  actor?: {
    id: string;
    username?: string;
    email?: string;
    name?: string;
  };

  owner?: {
    governmentId: string;
    fullName?: string;
    gender?: string;
    county?: string;
  };

  applicant?: {
    governmentId: string;
    fullName?: string;
    gender?: string;
    county?: string;
  };

  metadata?: Record<string, any>;

  createdAt: Date;
}
