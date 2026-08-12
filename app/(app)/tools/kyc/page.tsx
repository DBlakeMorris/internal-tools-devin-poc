import Link from "next/link";
import { requirePermission } from "@/lib/platform/auth";
import { getDb } from "@/lib/platform/db";
import {
  CASE_STATUSES,
  RISK_LEVELS,
  listCases,
  type CaseStatus,
  type RiskLevel,
} from "@/lib/kyc/cases";
import { StatusBadge } from "@/components/StatusBadge";

type SearchParams = { status?: string; risk?: string };

export default async function KycQueuePage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requirePermission("kyc.view");
  const { status, risk } = await searchParams;

  const statusFilter = CASE_STATUSES.includes(status as CaseStatus)
    ? (status as CaseStatus)
    : undefined;
  const riskFilter = RISK_LEVELS.includes(risk as RiskLevel) ? (risk as RiskLevel) : undefined;
  const cases = listCases(getDb(), { status: statusFilter, riskLevel: riskFilter });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">KYC Review Queue</h1>
        <p className="text-sm text-slate-600">
          Maker-checker: analysts recommend, compliance confirms, never the same person.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Status</span>
          <select
            name="status"
            defaultValue={statusFilter ?? ""}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="">All</option>
            {CASE_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Risk level</span>
          <select
            name="risk"
            defaultValue={riskFilter ?? ""}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="">All</option>
            {RISK_LEVELS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white"
        >
          Apply
        </button>
        <Link href="/tools/kyc" className="px-1 py-1.5 text-sm text-slate-600 underline">
          Reset
        </Link>
      </form>

      <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-2">Customer</th>
            <th className="px-4 py-2">Country</th>
            <th className="px-4 py-2">Risk</th>
            <th className="px-4 py-2">Status</th>
            <th className="px-4 py-2">Submitted</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {cases.map((kycCase) => (
            <tr key={kycCase.id} className="hover:bg-slate-50">
              <td className="px-4 py-2">
                <Link
                  href={`/tools/kyc/${kycCase.id}`}
                  className="font-medium text-slate-900 underline"
                >
                  {kycCase.customer_name}
                </Link>
              </td>
              <td className="px-4 py-2">{kycCase.country}</td>
              <td className="px-4 py-2">{kycCase.risk_level}</td>
              <td className="px-4 py-2">
                <StatusBadge status={kycCase.status} />
              </td>
              <td className="px-4 py-2 text-slate-500">
                {kycCase.submitted_at.slice(0, 10)}
              </td>
            </tr>
          ))}
          {cases.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                No cases match these filters.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
