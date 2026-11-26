import { afterEach, describe, expect, it } from "vitest";
import {
  configuredOrigin,
  hashPassword,
  isSameOrigin,
  normalizeUsername,
  validPassword,
  validUsername,
  verifyPassword,
} from "./security";

describe("admin security primitives", () => {
  const previous = process.env.APP_ORIGIN;
  afterEach(() => {
    if (previous === undefined) delete process.env.APP_ORIGIN;
    else process.env.APP_ORIGIN = previous;
  });
  it("hashes and verifies passwords without storing cleartext", async () => {
    const hash = await hashPassword("long-enough-password");
    expect(hash).not.toContain("long-enough-password");
    expect(await verifyPassword("long-enough-password", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
    expect(await verifyPassword("long-enough-password", "malformed")).toBe(
      false,
    );
    expect(validPassword("short")).toBe(false);
  });
  it("normalizes account identifiers and enforces the origin exactly", () => {
    expect(normalizeUsername("  Admin.Name  ")).toBe("admin.name");
    expect(validUsername("admin.name")).toBe(true);
    expect(validUsername("bad name")).toBe(false);
    process.env.APP_ORIGIN = "http://localhost:3000";
    expect(
      isSameOrigin(
        new Request("http://localhost:3000", {
          headers: { origin: "http://localhost:3000" },
        }),
      ),
    ).toBe(true);
    expect(
      isSameOrigin(
        new Request("http://localhost:3000", {
          headers: { origin: "http://evil.example" },
        }),
      ),
    ).toBe(false);
    expect(isSameOrigin(new Request("http://localhost:3000"))).toBe(false);
    process.env.APP_ORIGIN = "http://localhost:3000/path";
    expect(() => configuredOrigin()).toThrow("APP_ORIGIN");
  });
});
