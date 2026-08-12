import Link from "next/link";
import { requireUser } from "@/lib/platform/auth";

export default async function ForbiddenPage() {
  const user = await requireUser();

  return (
    <div className="max-w-lg space-y-3">
      <h1 className="text-xl font-semibold">Not available to your role</h1>
      <p className="text-sm text-slate-600">
        Your role ({user.role}) does not have access to this tool.
      </p>
      <Link href="/tools/kyc" className="text-sm text-slate-900 underline">
        Back to KYC Review Queue
      </Link>
    </div>
  );
}
