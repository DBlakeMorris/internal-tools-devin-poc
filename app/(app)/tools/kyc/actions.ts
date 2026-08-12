"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/platform/auth";
import { getDb } from "@/lib/platform/db";
import { AuthorizationError } from "@/lib/platform/rbac";
import { CaseStateError, confirmCase, recommendCase, type Decision } from "@/lib/kyc/cases";

function caseIdFrom(formData: FormData): number {
  const id = Number(formData.get("caseId"));
  if (!Number.isInteger(id)) throw new Error("Invalid case id");
  return id;
}

async function run(caseId: number, mutate: () => void) {
  try {
    mutate();
  } catch (error) {
    if (error instanceof AuthorizationError || error instanceof CaseStateError) {
      redirect(`/tools/kyc/${caseId}?error=${encodeURIComponent(error.message)}`);
    }
    throw error;
  }
  revalidatePath("/tools/kyc");
  redirect(`/tools/kyc/${caseId}`);
}

export async function recommend(formData: FormData) {
  const caseId = caseIdFrom(formData);
  const decision = formData.get("decision") as Decision;
  const actor = await requirePermission("kyc.recommend");
  await run(caseId, () => recommendCase(getDb(), actor, caseId, decision));
}

export async function confirm(formData: FormData) {
  const caseId = caseIdFrom(formData);
  const actor = await requirePermission("kyc.confirm");
  await run(caseId, () => confirmCase(getDb(), actor, caseId));
}
