import Link from "next/link";
import { signOut } from "@/app/login/actions";
import { requireUser } from "@/lib/platform/auth";
import { toolsForRole } from "@/lib/platform/registry";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const tools = toolsForRole(user.role);

  return (
    <div className="flex min-h-screen">
      <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4">
        <div>
          <div className="px-2 text-sm font-semibold tracking-tight">Internal Tools</div>
          <nav className="mt-4 space-y-1">
            {tools.map((tool) => (
              <Link
                key={tool.id}
                href={tool.href}
                className="block rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                {tool.name}
              </Link>
            ))}
          </nav>
        </div>
        <div className="border-t border-slate-200 pt-3">
          <div className="px-2 text-sm font-medium">{user.name}</div>
          <div className="px-2 text-xs text-slate-500">{user.role}</div>
          <form action={signOut}>
            <button
              type="submit"
              className="mt-2 w-full rounded-md border border-slate-200 px-2 py-1.5 text-sm hover:bg-slate-50"
            >
              Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
