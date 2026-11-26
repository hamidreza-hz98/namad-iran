import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { POST as retry } from "@/app/api/admin/messages/[id]/sms/route";
import { Message } from "@/lib/db/models";
import { initialSms, dispatchSms, publicSms } from "./service";
import { smsConfig } from "./adapter";
const uri = process.env.TEST_MONGODB_URI,
  origin = "http://localhost:3000";
let cookie = "";
const msg = () => ({
  type: "inquiry",
  name: "تست",
  contact: "test@example.com",
  body: "شرح آزمایشی",
  sms: initialSms(),
});
const context = (id: string) => ({ params: Promise.resolve({ id }) });
function request(auth = false, source = origin) {
  return new NextRequest(`${origin}/api/admin/messages/test/sms`, {
    method: "POST",
    headers: { origin: source, ...(auth ? { cookie } : {}) },
  });
}
describe.skipIf(!uri)("SMS dispatch", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    delete process.env.SMS_PROVIDER;
    delete process.env.SMS_ADMIN_PHONE;
    await bootstrapAdmin("sms.admin", "testing-sms-password");
    const response = await login(
      new NextRequest(`${origin}/api/admin/login`, {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({
          username: "sms.admin",
          password: "testing-sms-password",
        }),
      }),
    );
    cookie = `${sessionCookieName}=${response.cookies.get(sessionCookieName)?.value}`;
  });
  afterAll(async () => {
    delete process.env.SMS_PROVIDER;
    delete process.env.SMS_ADMIN_PHONE;
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("disables missing, invalid, unknown and explicitly disabled configurations", async () => {
    expect(smsConfig({})).toEqual({ enabled: false, reason: "disabled" });
    expect(smsConfig({ SMS_PROVIDER: "disabled" })).toEqual({
      enabled: false,
      reason: "disabled",
    });
    expect(smsConfig({ SMS_PROVIDER: "mock" })).toEqual({
      enabled: false,
      reason: "configuration",
    });
    expect(
      smsConfig({ SMS_PROVIDER: "real", SMS_ADMIN_PHONE: "+989123456789" }),
    ).toEqual({ enabled: false, reason: "configuration" });
    const record = await Message.create(msg());
    expect(record.sms.state).toBe("disabled");
    expect(await dispatchSms(String(record._id))).toBe("disabled");
    expect(await Message.exists({ _id: record._id })).toBeTruthy();
  });
  it("records mock success without changing message edit timestamp or duplicating concurrent attempts", async () => {
    process.env.SMS_PROVIDER = "mock";
    process.env.SMS_ADMIN_PHONE = "+989123456789";
    const record = await Message.create(msg());
    let calls = 0;
    const adapter = {
      async send() {
        calls++;
        return { kind: "sent" as const };
      },
    };
    const results = await Promise.all([
      dispatchSms(String(record._id), adapter),
      dispatchSms(String(record._id), adapter),
    ]);
    expect(results).toContain("sent");
    expect(calls).toBe(1);
    const updated = await Message.findById(record._id).lean();
    expect(updated?.sms?.state).toBe("sent");
    expect(updated?.sms?.attempts).toBe(1);
    expect(updated?.updatedAt.getTime()).toBe(record.updatedAt.getTime());
    expect(await dispatchSms(String(record._id), adapter)).toBe("unchanged");
    expect(calls).toBe(1);
  });
  it("records definitive failure and retries once, while uncertain outcomes are never retried automatically", async () => {
    const record = await Message.create(msg());
    expect(
      await dispatchSms(String(record._id), {
        async send() {
          return { kind: "rejected" };
        },
      }),
    ).toBe("failed");
    expect(await dispatchSms(String(record._id))).toBe("sent");
    expect((await Message.findById(record._id).lean())?.sms?.attempts).toBe(2);
    const uncertain = await Message.create(msg());
    expect(
      await dispatchSms(String(uncertain._id), {
        async send() {
          throw new Error("secret must not be stored");
        },
      }),
    ).toBe("unknown");
    expect(await dispatchSms(String(uncertain._id))).toBe("unchanged");
    const saved = await Message.findById(uncertain._id).lean();
    expect(saved?.sms?.reason).toBe("uncertain");
    expect(JSON.stringify(saved?.sms)).not.toContain("secret");
    expect(
      publicSms({ state: "sending", startedAt: new Date(Date.now() - 61000) })
        .state,
    ).toBe("unknown");
  });
  it("enforces admin and same-origin retry and preserves stored message on provider failure", async () => {
    const record = await Message.create(msg());
    const id = String(record._id);
    expect((await retry(request(), context(id))).status).toBe(401);
    expect(
      (await retry(request(true, "https://evil.example"), context(id))).status,
    ).toBe(403);
    expect((await retry(request(true), context(id))).status).toBe(200);
    expect((await Message.findById(id).lean())?.sms?.state).toBe("sent");
    expect(await Message.exists({ _id: id })).toBeTruthy();
  });
  it("records live-provider acceptance without storing credentials or making a network request", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          return: { status: 200 },
          entries: [{ messageid: 123 }],
        }),
        { status: 200 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    process.env.SMS_PROVIDER = "kavenegar";
    process.env.SMS_ADMIN_PHONE = "+989123456789";
    process.env.SMS_ENABLE_LIVE = "1";
    process.env.SMS_KAVENEGAR_API_KEY = "0123456789abcdef";
    process.env.SMS_KAVENEGAR_SENDER = "10004346";
    try {
      const record = await Message.create(msg());
      expect(await dispatchSms(String(record._id))).toBe("sent");
      const saved = await Message.findById(record._id).lean();
      expect(saved?.sms?.provider).toBe("kavenegar");
      expect(JSON.stringify(saved?.sms)).not.toContain("0123456789abcdef");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
      delete process.env.SMS_ENABLE_LIVE;
      delete process.env.SMS_KAVENEGAR_API_KEY;
      delete process.env.SMS_KAVENEGAR_SENDER;
      process.env.SMS_PROVIDER = "mock";
    }
  });
});
