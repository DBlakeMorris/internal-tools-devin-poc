import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/StatusBadge";
import { getCase } from "@/lib/kyc/cases";
import { requirePermission } from "@/lib/platform/auth";
import { getDb } from "@/lib/platform/db";
import { can } from "@/lib/platform/rbac";
import { findUser } from "@/lib/platform/users";
import { confirm, recommend } from "../actions";

export default async function KycCasePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await requirePermission("kyc.view");
  const { id } = await params;
  const { error } = await searchParams;

  const db = getDb();
  const kycCase = getCase(db, Number(id));
  if (!kycCase) notFound();

  const recommender = kycCase.recommended_by ? findUser(db, kycCase.recommended_by) : undefined;
  const decider = kycCase.decided_by ? findUser(db, kycCase.decided_by) : undefined;

  const isPending = kycCase.status === "pending";
  const isRecommended =
    kycCase.status === "recommended_approve" || kycCase.status === "recommended_reject";
  const ownRecommendation = kycCase.recommended_by === user.id;

  const canRecommend = can(user.role, "kyc.recommend") && isPending;
  const canConfirm = can(user.role, "kyc.confirm") && isRecommended && !ownRecommendation;

  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/tools/kyc" className="text-sm text-slate-600 underline">
        ← Back to queue
      </Link>

      <div className="flex items-center gap-3">
        <h1 className="text-xl font-semibold">{kycCase.customer_name}</h1>
        <StatusBadge status={kycCase.status} />
      </div>

      {error && (
        <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          {error}
        </p>
      )}

      <dl className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-white p-4 text-sm">
        <div>
          <dt className="text-slate-500">Country</dt>
          <dd>{kycCase.country}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Risk level</dt>
          <dd>{kycCase.risk_level}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Submitted</dt>
          <dd>{kycCase.submitted_at.slice(0, 10)}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Recommended by</dt>
          <dd>{recommender?.name ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Confirmed by</dt>
          <dd>{decider?.name ?? "—"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-slate-500">Notes</dt>
          <dd>{kycCase.notes}</dd>
        </div>
      </dl>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Actions for {user.role}
        </h2>
        <div className="flex gap-3">
          {canRecommend && (
            <>
              <form action={recommend}>
                <input type="hidden" name="caseId" value={kycCase.id} />
                <input type="hidden" name="decision" value="approve" />
                <button
                  type="submit"
                  className="rounded-md bg-emerald-600 px-3 py-2 text-sm font-medium text-white"
                >
                  Recommend approve
                </button>
              </form>
              <form action={recommend}>
                <input type="hidden" name="caseId" value={kycCase.id} />
                <input type="hidden" name="decision" value="reject" />
                <button
                  type="submit"
                  className="rounded-md bg-rose-600 px-3 py-2 text-sm font-medium text-white"
                >
                  Recommend reject
                </button>
              </form>
            </>
          )}
          {canConfirm && (
            <form action={confirm}>
              <input type="hidden" name="caseId" value={kycCase.id} />
              <button
                type="submit"
                className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white"
              >
                Confirm {kycCase.status === "recommended_approve" ? "approval" : "rejection"}
              </button>
            </form>
          )}
          {!canRecommend && !canConfirm && (
            <p className="text-sm text-slate-600">
              {isRecommended && ownRecommendation
                ? "Dual control: you recommended this case, so someone else must confirm it."
                : "No actions available to you on this case."}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
