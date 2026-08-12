import { beforeEach, describe, expect, it } from "vitest";
import { confirmCase, recommendCase } from "@/lib/kyc/cases";
import { createDatabase, type DB } from "@/lib/platform/db";
import { AuthorizationError } from "@/lib/platform/rbac";
import type { User } from "@/lib/platform/users";

const analyst: User = { id: 1, name: "Asha Patel", email: "asha@example.com", role: "analyst" };
const compliance: User = {
  id: 2,
  name: "Marcus Cole",
  email: "marcus@example.com",
  role: "compliance",
};

let db: DB;

beforeEach(() => {
  db = createDatabase(":memory:");
  const insertUser = db.prepare("INSERT INTO users (id, name, email, role) VALUES (?, ?, ?, ?)");
  for (const user of [analyst, compliance]) {
    insertUser.run(user.id, user.name, user.email, user.role);
  }
});

function insertCase(status: string, recommendedBy: number | null = null): number {
  const info = db
    .prepare(
      `INSERT INTO kyc_cases (customer_name, country, risk_level, status, submitted_at, notes, recommended_by)
       VALUES ('Northwind Trading Ltd', 'GB', 'high', ?, '2026-08-01T09:12:00Z', '', ?)`,
    )
    .run(status, recommendedBy);
  return Number(info.lastInsertRowid);
}

function auditCount(): number {
  const row = db.prepare("SELECT COUNT(*) AS count FROM audit_log").get() as { count: number };
  return row.count;
}

describe("KYC maker-checker authorization", () => {
  it("rejects an analyst confirming an approval", () => {
    const caseId = insertCase("recommended_approve", analyst.id);

    expect(() => confirmCase(db, analyst, caseId)).toThrow(AuthorizationError);
    expect(auditCount()).toBe(0);
  });

  it("rejects compliance confirming their own recommendation", () => {
    const caseId = insertCase("recommended_approve", compliance.id);

    expect(() => confirmCase(db, compliance, caseId)).toThrow(AuthorizationError);
    expect(auditCount()).toBe(0);
  });

  it("writes an audit row for every state change", () => {
    const caseId = insertCase("pending");

    recommendCase(db, analyst, caseId, "approve");
    confirmCase(db, compliance, caseId);

    const events = db
      .prepare("SELECT actor_id, action, entity_id FROM audit_log ORDER BY id")
      .all() as { actor_id: number; action: string; entity_id: string }[];
    expect(events).toEqual([
      { actor_id: analyst.id, action: "kyc.recommend_approve", entity_id: String(caseId) },
      { actor_id: compliance.id, action: "kyc.confirm_approved", entity_id: String(caseId) },
    ]);
  });
});
