import crypto from "node:crypto";

export const SESSION_COOKIE = "itp_session";

const SECRET = process.env.SESSION_SECRET ?? "dev-only-insecure-session-secret";

function sign(payload: string): string {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
}

/** Returns a `<userId>.<hmac>` token for a signed, tamper-evident session cookie. */
export function createSessionToken(userId: number): string {
  const payload = String(userId);
  return `${payload}.${sign(payload)}`;
}

export function readSessionToken(token: string | undefined): number | null {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const given = Buffer.from(signature);
  const want = Buffer.from(expected);
  if (given.length !== want.length || !crypto.timingSafeEqual(given, want)) return null;
  const userId = Number(payload);
  return Number.isInteger(userId) ? userId : null;
}
