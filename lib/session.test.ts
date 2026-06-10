import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { signSession, verifySession } from "./session";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-value-at-least-32-characters-long";
});

afterEach(() => {
  vi.useRealTimers();
});

describe("session", () => {
  it("verifies a freshly signed token and returns the username", () => {
    const token = signSession("admin");
    expect(verifySession(token)).toEqual({ username: "admin" });
  });

  it("rejects a token with a tampered signature", () => {
    const token = signSession("admin");
    const flippedLast = token.endsWith("A") ? "B" : "A";
    const tampered = token.slice(0, -1) + flippedLast;
    expect(verifySession(tampered)).toBeNull();
  });

  it("rejects a forged payload whose signature no longer matches", () => {
    const token = signSession("admin");
    const signature = token.split(".")[1];
    const forgedPayload = Buffer.from(`attacker.${Date.now() + 60_000}`).toString("base64url");
    expect(verifySession(`${forgedPayload}.${signature}`)).toBeNull();
  });

  it("rejects an expired token", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    const token = signSession("admin");
    // Advance past the 8h TTL.
    vi.setSystemTime(new Date("2026-01-01T09:00:00Z"));
    expect(verifySession(token)).toBeNull();
  });

  it("rejects garbage and empty strings", () => {
    expect(verifySession("not-a-token")).toBeNull();
    expect(verifySession("a.b.c")).toBeNull();
    expect(verifySession("")).toBeNull();
    expect(verifySession(undefined)).toBeNull();
  });
});
