import { NextResponse } from "next/server";
import { checkCredentials } from "@/lib/credentials";
import { signSession } from "@/lib/session";

const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8h, matches the signed token TTL.

export async function POST(request: Request) {
  const { username, password } = await readCredentials(request);

  if (!checkCredentials(username, password)) {
    // Same message for wrong user or wrong password — no account enumeration.
    return NextResponse.json({ error: "invalid credentials" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set("session", signSession(username), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

async function readCredentials(
  request: Request,
): Promise<{ username: string; password: string }> {
  try {
    const body = (await request.json()) as { username?: unknown; password?: unknown };
    return {
      username: typeof body.username === "string" ? body.username : "",
      password: typeof body.password === "string" ? body.password : "",
    };
  } catch {
    // Malformed/empty body is treated as empty credentials → 401, same as wrong creds.
    return { username: "", password: "" };
  }
}
