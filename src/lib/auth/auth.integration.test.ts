import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin, authenticate } from "./service";
import { Admin, AdminSession, LoginAttempt } from "./models";
import { sessionCookieName } from "./security";
import { POST as loginRoute } from "@/app/api/admin/login/route";
import { POST as logoutRoute } from "@/app/api/admin/logout/route";
import { GET as meRoute } from "@/app/api/admin/me/route";

const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
const password = "sufficiently-long-passphrase";
function request(
  path: string,
  body?: object,
  originValue = origin,
  cookie?: string,
) {
  return new NextRequest(`${origin}${path}`, {
    method: "POST",
    headers: {
      origin: originValue,
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body ?? {}),
  });
}
describe.skipIf(!uri)("admin authorization with isolated MongoDB", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe integration URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    expect(await bootstrapAdmin("Admin.Example", password)).toBe(true);
    expect(await bootstrapAdmin("another", "another-long-passphrase")).toBe(
      false,
    );
    await Promise.all([
      Admin.createIndexes(),
      AdminSession.createIndexes(),
      LoginAttempt.createIndexes(),
    ]);
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("rejects cross-origin, missing, invalid and unauthenticated requests", async () => {
    expect(
      (
        await loginRoute(
          request(
            "/api/admin/login",
            { username: "admin.example", password },
            "https://evil.example",
          ),
        )
      ).status,
    ).toBe(403);
    expect((await loginRoute(request("/api/admin/login", {}))).status).toBe(
      400,
    );
    expect(
      (
        await loginRoute(
          request("/api/admin/login", {
            username: "admin.example",
            password: "wrong",
          }),
        )
      ).status,
    ).toBe(401);
    expect(
      (await meRoute(new NextRequest(`${origin}/api/admin/me`))).status,
    ).toBe(401);
    expect((await logoutRoute(request("/api/admin/logout"))).status).toBe(401);
  });
  it("creates a protected session, rejects forged/expired/disabled sessions and revokes on logout", async () => {
    const response = await loginRoute(
      request("/api/admin/login", { username: "ADMIN.EXAMPLE", password }),
    );
    expect(response.status).toBe(200);
    const token = response.cookies.get(sessionCookieName)?.value;
    expect(token).toMatch(/^[a-f0-9]{64}$/);
    const header = response.headers.get("set-cookie") || "";
    expect(header.toLowerCase()).toContain("httponly");
    expect(header.toLowerCase()).toContain("samesite=strict");
    expect(await AdminSession.exists({ _id: token })).toBeNull();
    const cookie = `${sessionCookieName}=${token}`;
    expect(
      (
        await meRoute(
          new NextRequest(`${origin}/api/admin/me`, { headers: { cookie } }),
        )
      ).status,
    ).toBe(200);
    expect(await authenticate("a".repeat(64))).toBeNull();
    await Admin.updateOne({ _id: "primary" }, { enabled: false });
    expect(await authenticate(token)).toBeNull();
    await Admin.updateOne({ _id: "primary" }, { enabled: true });
    await AdminSession.updateMany({}, { expiresAt: new Date(0) });
    expect(await authenticate(token)).toBeNull();
    const secondLogin = await loginRoute(
      request("/api/admin/login", { username: "admin.example", password }),
    );
    const activeToken = secondLogin.cookies.get(sessionCookieName)?.value;
    expect(activeToken).toBeDefined();
    const activeCookie = `${sessionCookieName}=${activeToken}`;
    expect(
      (
        await logoutRoute(
          request(
            "/api/admin/logout",
            {},
            "https://evil.example",
            activeCookie,
          ),
        )
      ).status,
    ).toBe(403);
    expect(await authenticate(activeToken)).not.toBeNull();
    expect(
      (
        await logoutRoute(
          request("/api/admin/logout", {}, origin, activeCookie),
        )
      ).status,
    ).toBe(200);
    expect(await authenticate(activeToken)).toBeNull();
  });
  it("limits repeated attempts across requests", async () => {
    await LoginAttempt.deleteMany({});
    for (let i = 0; i < 8; i++)
      expect(
        (
          await loginRoute(
            request("/api/admin/login", {
              username: "admin.example",
              password: "wrong",
            }),
          )
        ).status,
      ).toBe(401);
    expect(
      (
        await loginRoute(
          request("/api/admin/login", { username: "admin.example", password }),
        )
      ).status,
    ).toBe(429);
  });
});
