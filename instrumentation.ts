/** Fail fast at server startup rather than serving errors on every request. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { assertStartupConfig } = await import("@/lib/platform/startup");
  assertStartupConfig();
}
