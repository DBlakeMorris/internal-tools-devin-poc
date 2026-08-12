import { requireSessionSecret } from "./session";

/** Node-only: refuses to boot a misconfigured server instead of failing per request. */
export function assertStartupConfig(): void {
  try {
    requireSessionSecret();
  } catch (error) {
    console.error(`\n${(error as Error).message}\n`);
    process.exit(1);
  }
}
