import type { DB } from "./db";
import type { User } from "./users";

export type AuditRow = {
  id: number;
  timestamp: string;
  actor_id: number;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  details: string;
};

export type AuditEvent = {
  actor: User;
  action: string;
  entityType: string;
  entityId: string | number;
  details: Record<string, unknown>;
};

/**
 * Appends one audit row. Callers must invoke this inside the same transaction
 * as the mutation being recorded. There is deliberately no update or delete.
 */
export function recordAuditEvent(db: DB, event: AuditEvent): void {
  db.prepare(
    `INSERT INTO audit_log (timestamp, actor_id, actor_name, action, entity_type, entity_id, details)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    new Date().toISOString(),
    event.actor.id,
    event.actor.name,
    event.action,
    event.entityType,
    String(event.entityId),
    JSON.stringify(event.details),
  );
}

export type AuditFilters = {
  actorId?: number;
  entityType?: string;
};

export function listAuditEvents(db: DB, filters: AuditFilters = {}): AuditRow[] {
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (filters.actorId !== undefined) {
    where.push("actor_id = ?");
    params.push(filters.actorId);
  }
  if (filters.entityType) {
    where.push("entity_type = ?");
    params.push(filters.entityType);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  return db
    .prepare(`SELECT * FROM audit_log ${clause} ORDER BY id DESC`)
    .all(...params) as AuditRow[];
}
