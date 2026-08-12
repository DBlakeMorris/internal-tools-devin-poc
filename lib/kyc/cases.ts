import { recordAuditEvent } from "../platform/audit";
import type { DB } from "../platform/db";
import { AuthorizationError, assertCan } from "../platform/rbac";
import type { User } from "../platform/users";

export const RISK_LEVELS = ["low", "medium", "high"] as const;
export const CASE_STATUSES = [
  "pending",
  "recommended_approve",
  "recommended_reject",
  "approved",
  "rejected",
] as const;

export type RiskLevel = (typeof RISK_LEVELS)[number];
export type CaseStatus = (typeof CASE_STATUSES)[number];
export type Decision = "approve" | "reject";

export type KycCase = {
  id: number;
  customer_name: string;
  country: string;
  risk_level: RiskLevel;
  status: CaseStatus;
  submitted_at: string;
  notes: string;
  recommended_by: number | null;
  decided_by: number | null;
};

export class CaseStateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CaseStateError";
  }
}

const RECOMMENDED_STATUS: Record<Decision, CaseStatus> = {
  approve: "recommended_approve",
  reject: "recommended_reject",
};

const CONFIRMED_STATUS: Record<CaseStatus, CaseStatus | undefined> = {
  pending: undefined,
  recommended_approve: "approved",
  recommended_reject: "rejected",
  approved: undefined,
  rejected: undefined,
};

export type CaseFilters = {
  status?: CaseStatus;
  riskLevel?: RiskLevel;
};

export function listCases(db: DB, filters: CaseFilters = {}): KycCase[] {
  const where: string[] = [];
  const params: string[] = [];
  if (filters.status) {
    where.push("status = ?");
    params.push(filters.status);
  }
  if (filters.riskLevel) {
    where.push("risk_level = ?");
    params.push(filters.riskLevel);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  return db
    .prepare(`SELECT * FROM kyc_cases ${clause} ORDER BY submitted_at DESC, id DESC`)
    .all(...params) as KycCase[];
}

export function getCase(db: DB, id: number): KycCase | undefined {
  return db.prepare("SELECT * FROM kyc_cases WHERE id = ?").get(id) as KycCase | undefined;
}

function requireCase(db: DB, id: number): KycCase {
  const kycCase = getCase(db, id);
  if (!kycCase) throw new CaseStateError(`Case ${id} not found`);
  return kycCase;
}

/** Maker step: an analyst proposes a decision on a pending case. */
export function recommendCase(
  db: DB,
  actor: User,
  caseId: number,
  decision: Decision,
): KycCase {
  assertCan(actor.role, "kyc.recommend");
  return db.transaction(() => {
    const kycCase = requireCase(db, caseId);
    if (kycCase.status !== "pending") {
      throw new CaseStateError(`Case ${caseId} is ${kycCase.status}, not pending`);
    }
    const status = RECOMMENDED_STATUS[decision];
    db.prepare("UPDATE kyc_cases SET status = ?, recommended_by = ? WHERE id = ?").run(
      status,
      actor.id,
      caseId,
    );
    recordAuditEvent(db, {
      actor,
      action: `kyc.recommend_${decision}`,
      entityType: "kyc_case",
      entityId: caseId,
      details: { from: kycCase.status, to: status, customer_name: kycCase.customer_name },
    });
    return requireCase(db, caseId);
  })();
}

/** Checker step: compliance confirms someone else's recommendation (dual control). */
export function confirmCase(db: DB, actor: User, caseId: number): KycCase {
  assertCan(actor.role, "kyc.confirm");
  return db.transaction(() => {
    const kycCase = requireCase(db, caseId);
    const status = CONFIRMED_STATUS[kycCase.status];
    if (!status) {
      throw new CaseStateError(`Case ${caseId} is ${kycCase.status} and cannot be confirmed`);
    }
    if (kycCase.recommended_by === actor.id) {
      throw new AuthorizationError(
        "Dual control: a case cannot be confirmed by the user who recommended it",
      );
    }
    db.prepare("UPDATE kyc_cases SET status = ?, decided_by = ? WHERE id = ?").run(
      status,
      actor.id,
      caseId,
    );
    recordAuditEvent(db, {
      actor,
      action: `kyc.confirm_${status}`,
      entityType: "kyc_case",
      entityId: caseId,
      details: {
        from: kycCase.status,
        to: status,
        recommended_by: kycCase.recommended_by,
        customer_name: kycCase.customer_name,
      },
    });
    return requireCase(db, caseId);
  })();
}
