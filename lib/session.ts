import { createHmac, timingSafeEqual } from "node:crypto";

export type Session = { username: string };

// 8 hours — matches the cookie Max-Age set by /api/login.
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export function signSession(username: string): string {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(`${username}.${expiresAt}`).toString("base64url");
  return `${payload}.${signPayload(payload)}`;
}

export function verifySession(token: string | null | undefined): Session | null {
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;

  if (!signaturesMatch(signature, signPayload(payload))) return null;

  const decoded = Buffer.from(payload, "base64url").toString();
  const separator = decoded.lastIndexOf(".");
  if (separator === -1) return null;

  const username = decoded.slice(0, separator);
  const expiresAt = Number(decoded.slice(separator + 1));
  if (!username || !Number.isFinite(expiresAt) || Date.now() > expiresAt) return null;

  return { username };
}

function signPayload(payload: string): string {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return secret;
}

function signaturesMatch(actual: string, expected: string): boolean {
  const actualBytes = Buffer.from(actual);
  const expectedBytes = Buffer.from(expected);
  // timingSafeEqual throws on length mismatch and would leak length; guard first.
  if (actualBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(actualBytes, expectedBytes);
}
