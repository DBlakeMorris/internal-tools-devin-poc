import Link from "next/link";
import { listAuditEvents } from "@/lib/platform/audit";
import { requirePermission } from "@/lib/platform/auth";
import { getDb } from "@/lib/platform/db";
import { listUsers } from "@/lib/platform/users";

const ENTITY_TYPES = ["kyc_case"];

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ actor?: string; entity?: string }>;
}) {
  await requirePermission("audit.view");
  const { actor, entity } = await searchParams;

  const db = getDb();
  const users = listUsers(db);
  const actorId = users.some((user) => String(user.id) === actor) ? Number(actor) : undefined;
  const entityType = ENTITY_TYPES.includes(entity ?? "") ? entity : undefined;
  const events = listAuditEvents(db, { actorId, entityType });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Audit Log</h1>
        <p className="text-sm text-slate-600">
          Append-only record of every state change. Read-only, newest first.
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-3" method="get">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Actor</span>
          <select
            name="actor"
            defaultValue={actorId ? String(actorId) : ""}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="">All</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Entity</span>
          <select
            name="entity"
            defaultValue={entityType ?? ""}
            className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
          >
            <option value="">All</option>
            {ENTITY_TYPES.map((value) => (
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
        <Link href="/tools/audit" className="px-1 py-1.5 text-sm text-slate-600 underline">
          Reset
        </Link>
      </form>

      <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-2">Timestamp</th>
            <th className="px-4 py-2">Actor</th>
            <th className="px-4 py-2">Action</th>
            <th className="px-4 py-2">Entity</th>
            <th className="px-4 py-2">Details</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {events.map((event) => (
            <tr key={event.id}>
              <td className="px-4 py-2 whitespace-nowrap text-slate-500">
                {event.timestamp.replace("T", " ").slice(0, 19)}
              </td>
              <td className="px-4 py-2">{event.actor_name}</td>
              <td className="px-4 py-2 font-medium">{event.action}</td>
              <td className="px-4 py-2">
                {event.entity_type}#{event.entity_id}
              </td>
              <td className="px-4 py-2 font-mono text-xs text-slate-600">{event.details}</td>
            </tr>
          ))}
          {events.length === 0 && (
            <tr>
              <td colSpan={5} className="px-4 py-6 text-center text-slate-500">
                No audit events yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
