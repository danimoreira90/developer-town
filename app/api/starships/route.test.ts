import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET } from "./route";

describe("GET /api/starships", () => {
  it("returns 401 JSON when no session cookie is present", async () => {
    const response = await GET(new NextRequest("http://localhost/api/starships"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "unauthorized" });
  });
});
