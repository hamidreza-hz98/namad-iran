import { afterEach, describe, expect, it, vi } from "vitest";
import { kavenegarAdapter, smsConfig } from "./adapter";
const env = {
  SMS_PROVIDER: "kavenegar",
  SMS_ADMIN_PHONE: "09123456789",
  SMS_KAVENEGAR_API_KEY: "0123456789abcdef",
  SMS_KAVENEGAR_SENDER: "10004346",
};
afterEach(() => vi.unstubAllGlobals());
describe("Kavenegar SMS adapter", () => {
  it("requires explicit live enablement and complete validated configuration", () => {
    expect(smsConfig(env)).toEqual({ enabled: false, reason: "configuration" });
    expect(
      smsConfig({
        ...env,
        SMS_ENABLE_LIVE: "1",
        SMS_KAVENEGAR_API_KEY: "bad/path",
      }).enabled,
    ).toBe(false);
    expect(smsConfig({ ...env, SMS_ENABLE_LIVE: "1" }).enabled).toBe(true);
  });
  it("posts to the fixed provider endpoint and accepts only a confirmed single result", async () => {
    const config = smsConfig({ ...env, SMS_ENABLE_LIVE: "1" });
    if (!config.enabled || config.provider !== "kavenegar")
      throw new Error("bad test configuration");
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
    const input = {
      recipient: config.recipient,
      text: "آزمون",
      idempotencyKey: "test",
    };
    expect(await kavenegarAdapter(config).send(input)).toEqual({
      kind: "sent",
    });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe(
      `https://api.kavenegar.com/v1/${env.SMS_KAVENEGAR_API_KEY}/sms/send.json`,
    );
    expect(options.method).toBe("POST");
    expect(options.redirect).toBe("error");
    expect(options.body.get("receptor")).toBe(config.recipient);
    fetchMock.mockResolvedValueOnce(new Response("error", { status: 500 }));
    expect(await kavenegarAdapter(config).send(input)).toEqual({
      kind: "unknown",
    });
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ return: { status: 200 }, entries: [] }), {
        status: 200,
      }),
    );
    expect(await kavenegarAdapter(config).send(input)).toEqual({
      kind: "unknown",
    });
    fetchMock.mockRejectedValueOnce(new Error("secret"));
    expect(await kavenegarAdapter(config).send(input)).toEqual({
      kind: "unknown",
    });
  });
});
