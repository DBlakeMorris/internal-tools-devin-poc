import { requireSessionSecret } from "@/lib/platform/session";

/** Fail fast at server startup rather than serving errors on every request. */
export async function register() {
  try {
    requireSessionSecret();
  } catch (error) {
    console.error(`\n${(error as Error).message}\n`);
    process.exit(1);
  }
}
