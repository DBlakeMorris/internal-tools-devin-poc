import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/platform/auth";

export default async function HomePage() {
  const user = await getCurrentUser();
  redirect(user ? "/tools/kyc" : "/login");
}
