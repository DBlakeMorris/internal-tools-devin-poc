import { getDb } from "@/lib/platform/db";
import { listUsers } from "@/lib/platform/users";
import { signIn } from "./actions";

export default function LoginPage() {
  const users = listUsers(getDb());

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Internal Tools Platform</h1>
        <p className="mt-1 text-sm text-slate-600">
          Demo mode — pick a user to sign in. No passwords in this POC.
        </p>
      </div>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
        {users.map((user) => (
          <li key={user.id}>
            <form action={signIn}>
              <input type="hidden" name="userId" value={user.id} />
              <button
                type="submit"
                className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"
              >
                <span>
                  <span className="block font-medium">{user.name}</span>
                  <span className="block text-xs text-slate-500">{user.email}</span>
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                  {user.role}
                </span>
              </button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
