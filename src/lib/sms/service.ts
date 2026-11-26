import { randomBytes } from "node:crypto";
import { connectDatabase } from "@/lib/db/connect";
import { Message } from "@/lib/db/models";
import {
  kavenegarAdapter,
  mockAdapter,
  smsConfig,
  type SmsAdapter,
} from "./adapter";
export function initialSms() {
  const config = smsConfig();
  return config.enabled
    ? { state: "pending", attempts: 0, reason: "", provider: config.provider }
    : { state: "disabled", attempts: 0, reason: config.reason, provider: "" };
}
export function publicSms(sms?: {
  state?: string;
  attempts?: number;
  startedAt?: Date;
  finishedAt?: Date;
  reason?: string;
  provider?: string;
}) {
  if (!sms)
    return {
      state: "disabled",
      reason: "disabled",
      attempts: 0,
      provider: "",
      startedAt: null,
      finishedAt: null,
    };
  const stale =
    sms.state === "sending" &&
    sms.startedAt &&
    Date.now() - new Date(sms.startedAt).getTime() > 60000;
  return {
    state: stale ? "unknown" : sms.state,
    reason: stale ? "uncertain" : sms.reason || "",
    attempts: sms.attempts || 0,
    provider: sms.provider || "",
    startedAt: sms.startedAt || null,
    finishedAt: sms.finishedAt || null,
  };
}
export async function dispatchSms(messageId: string, adapter?: SmsAdapter) {
  await connectDatabase();
  const config = smsConfig();
  if (!config.enabled) {
    await Message.updateOne(
      {
        _id: messageId,
        "sms.state": { $in: ["pending", "failed", "disabled"] },
      },
      {
        $set: {
          "sms.state": "disabled",
          "sms.reason": config.reason,
          "sms.provider": "",
        },
      },
      { timestamps: false },
    );
    return "disabled" as const;
  }
  const token = randomBytes(24).toString("hex");
  const item = await Message.findOneAndUpdate(
    { _id: messageId, "sms.state": { $in: ["pending", "failed", "disabled"] } },
    {
      $set: {
        "sms.state": "sending",
        "sms.attemptId": token,
        "sms.startedAt": new Date(),
        "sms.reason": "",
        "sms.provider": config.provider,
      },
      $inc: { "sms.attempts": 1 },
    },
    { returnDocument: "after", timestamps: false },
  )
    .select("_id")
    .lean();
  if (!item) return "unchanged" as const;
  let outcome: "sent" | "rejected" | "unknown" = "unknown";
  try {
    outcome = (
      await (
        adapter ||
        (config.provider === "mock" ? mockAdapter : kavenegarAdapter(config))
      ).send({
        recipient: config.recipient,
        text: "درخواست جدیدی در سایت نماد ایران ثبت شد.",
        idempotencyKey: `namad-message-${messageId}`,
      })
    ).kind;
  } catch {
    outcome = "unknown";
  }
  const state =
    outcome === "sent" ? "sent" : outcome === "rejected" ? "failed" : "unknown";
  await Message.updateOne(
    { _id: messageId, "sms.state": "sending", "sms.attemptId": token },
    {
      $set: {
        "sms.state": state,
        "sms.reason":
          outcome === "rejected"
            ? "rejected"
            : outcome === "unknown"
              ? "uncertain"
              : "",
        "sms.finishedAt": new Date(),
      },
      $unset: { "sms.attemptId": 1 },
    },
    { timestamps: false },
  );
  return state;
}
