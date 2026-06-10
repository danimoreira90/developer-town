import { beforeAll, describe, expect, it } from "vitest";
import { checkCredentials } from "./credentials";

beforeAll(() => {
  process.env.APP_USERNAME = "admin";
  process.env.APP_PASSWORD = "starwars-2026";
});

describe("checkCredentials", () => {
  it("accepts the correct username and password", () => {
    expect(checkCredentials("admin", "starwars-2026")).toBe(true);
  });

  it("rejects a wrong username", () => {
    expect(checkCredentials("root", "starwars-2026")).toBe(false);
  });

  it("rejects a wrong password", () => {
    expect(checkCredentials("admin", "wrong")).toBe(false);
  });

  it("rejects empty fields", () => {
    expect(checkCredentials("", "")).toBe(false);
  });
});
