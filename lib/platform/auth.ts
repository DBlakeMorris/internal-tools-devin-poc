import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { can, type Permission } from "./rbac";
import { SESSION_COOKIE, readSessionToken } from "./session";
import { findUser, type User } from "./users";

export async function getCurrentUser(): Promise<User | null> {
  const store = await cookies();
  const userId = readSessionToken(store.get(SESSION_COOKIE)?.value);
  if (userId === null) return null;
  return findUser(getDb(), userId) ?? null;
}

/** Server-side gate for every page and mutation: no valid session, no access. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Page-level gate: a role without the permission never reaches the route. */
export async function requirePermission(permission: Permission): Promise<User> {
  const user = await requireUser();
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}
