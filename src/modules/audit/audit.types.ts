export interface AuditActor {
  id: string;
  username?: string;
  email?: string;
  name?: string;
}

export interface AuditChange {
  field: string;
  oldValue?: unknown;
  newValue?: unknown;
}

export interface AuditEventInput {
  entityType: string;
  entityId: string;

  action: string;

  actor?: {
    sub: string;
    preferred_username?: string;
    email?: string;
    name?: string;
  };

  before?: Record<string, any>;
  after?: Record<string, any>;

  metadata?: Record<string, any>;
}

export interface AuditEvent {
  entityType: string;
  entityId: string;

  action: string;

  actor?: AuditActor;

  changes: AuditChange[];

  metadata?: Record<string, any>;

  createdAt: Date;
}
