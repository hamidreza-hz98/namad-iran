import { safePhone } from "@/lib/content/safe-links";
export type SmsConfig =
  | { enabled: false; reason: "disabled" | "configuration" }
  | { enabled: true; provider: "mock"; recipient: string }
  | {
      enabled: true;
      provider: "kavenegar";
      recipient: string;
      apiKey: string;
      sender: string;
    };
export function smsConfig(
  env: {
    SMS_PROVIDER?: string;
    SMS_ADMIN_PHONE?: string;
    SMS_ENABLE_LIVE?: string;
    SMS_KAVENEGAR_API_KEY?: string;
    SMS_KAVENEGAR_SENDER?: string;
  } = {
    SMS_PROVIDER: process.env.SMS_PROVIDER,
    SMS_ADMIN_PHONE: process.env.SMS_ADMIN_PHONE,
    SMS_ENABLE_LIVE: process.env.SMS_ENABLE_LIVE,
    SMS_KAVENEGAR_API_KEY: process.env.SMS_KAVENEGAR_API_KEY,
    SMS_KAVENEGAR_SENDER: process.env.SMS_KAVENEGAR_SENDER,
  },
): SmsConfig {
  if (!env.SMS_PROVIDER || env.SMS_PROVIDER === "disabled")
    return { enabled: false, reason: "disabled" };
  const recipient = safePhone(env.SMS_ADMIN_PHONE || "");
  if (!recipient) return { enabled: false, reason: "configuration" };
  if (env.SMS_PROVIDER === "mock")
    return { enabled: true, provider: "mock", recipient };
  const apiKey = env.SMS_KAVENEGAR_API_KEY || "";
  const sender = env.SMS_KAVENEGAR_SENDER || "";
  if (
    env.SMS_PROVIDER === "kavenegar" &&
    env.SMS_ENABLE_LIVE === "1" &&
    /^[A-Za-z0-9_-]{16,128}$/.test(apiKey) &&
    /^\d{4,20}$/.test(sender)
  )
    return { enabled: true, provider: "kavenegar", recipient, apiKey, sender };
  return { enabled: false, reason: "configuration" };
}
export type SmsOutcome =
  { kind: "sent" } | { kind: "rejected" } | { kind: "unknown" };
export type SmsAdapter = {
  send(input: {
    recipient: string;
    text: string;
    idempotencyKey: string;
  }): Promise<SmsOutcome>;
};
// This local adapter never performs network I/O and never logs submitted data.
export const mockAdapter: SmsAdapter = {
  async send() {
    return { kind: "sent" };
  },
};

/** Sends only after explicit live configuration. Never log the credential-bearing URL. */
export function kavenegarAdapter(
  config: Extract<SmsConfig, { enabled: true; provider: "kavenegar" }>,
): SmsAdapter {
  return {
    async send({ recipient, text }) {
      try {
        const response = await fetch(
          `https://api.kavenegar.com/v1/${config.apiKey}/sms/send.json`,
          {
            method: "POST",
            headers: { "content-type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              sender: config.sender,
              receptor: recipient,
              message: text,
            }),
            signal: AbortSignal.timeout(8000),
            redirect: "error",
            cache: "no-store",
          },
        );
        // A failure, unexpected response, or transport error can be ambiguous. Never auto-retry it.
        if (!response.ok) return { kind: "unknown" };
        const data: unknown = await response.json();
        if (
          data &&
          typeof data === "object" &&
          "return" in data &&
          "entries" in data
        ) {
          const value = data as {
            return?: { status?: unknown };
            entries?: unknown;
          };
          if (
            value.return?.status === 200 &&
            Array.isArray(value.entries) &&
            value.entries.length === 1 &&
            value.entries[0]?.messageid
          )
            return { kind: "sent" };
        }
        return { kind: "unknown" };
      } catch {
        return { kind: "unknown" };
      }
    },
  };
}
