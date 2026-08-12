import type { CaseStatus } from "@/lib/kyc/cases";

const STYLES: Record<CaseStatus, string> = {
  pending: "bg-slate-100 text-slate-700",
  recommended_approve: "bg-amber-100 text-amber-800",
  recommended_reject: "bg-amber-100 text-amber-800",
  approved: "bg-emerald-100 text-emerald-800",
  rejected: "bg-rose-100 text-rose-800",
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return (
    <span className={`rounded-full px-2 py-1 text-xs font-medium ${STYLES[status]}`}>
      {status}
    </span>
  );
}
