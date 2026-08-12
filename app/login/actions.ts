"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/platform/db";
import { SESSION_COOKIE, createSessionToken } from "@/lib/platform/session";
import { findUser } from "@/lib/platform/users";

export async function signIn(formData: FormData) {
  const userId = Number(formData.get("userId"));
  const user = findUser(getDb(), userId);
  if (!user) throw new Error("Unknown demo user");

  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(user.id), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
  });
  redirect("/tools/kyc");
}

export async function signOut() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
