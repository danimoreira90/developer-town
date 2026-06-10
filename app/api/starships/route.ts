import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/session";
import { getStarships } from "@/lib/swapi";

export async function GET(request: NextRequest) {
  const session = verifySession(request.cookies.get("session")?.value);
  if (!session) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
    const starships = await getStarships();
    return NextResponse.json({ starships });
  } catch {
    // Upstream SWAPI failure or unexpected shape — surface as 502, no internal leak.
    return NextResponse.json({ error: "upstream unavailable" }, { status: 502 });
  }
}
