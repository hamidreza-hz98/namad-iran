import { NextRequest, after } from "next/server";
import { dispatchSms } from "@/lib/sms/service";
import { isSameOrigin } from "@/lib/auth/security";
import { json } from "@/lib/auth/http";
import { boundedBody } from "@/lib/media/http";
import { contentError, readContentJson } from "@/lib/content/http";
import { ContentError } from "@/lib/content/taxonomy";
import {
  MAX_MULTIPART_BYTES,
  MAX_ATTACHMENTS,
} from "@/lib/attachments/service";
import {
  consumeInboundLimit,
  parseInbound,
  saveInbound,
} from "@/lib/content/inbound";
export const runtime = "nodejs";
async function readForm(request: NextRequest) {
  const type = request.headers.get("content-type") || "";
  if (!/^multipart\/form-data\s*;/i.test(type))
    return { payload: await readContentJson(request), files: [] as File[] };
  const bytes = await boundedBody(request, MAX_MULTIPART_BYTES);
  if (!bytes)
    throw new ContentError(400, "درخواست خالی یا بیش از حد بزرگ است.");
  let form: FormData;
  try {
    form = await new Request(request.url, {
      method: "POST",
      headers: { "content-type": type },
      body: new Uint8Array(bytes),
    }).formData();
  } catch {
    throw new ContentError(400, "فرمت فایل ارسالی معتبر نیست.");
  }
  const payloads = form.getAll("payload"),
    files = form.getAll("files");
  if (
    [...form.keys()].some((key) => key !== "payload" && key !== "files") ||
    payloads.length !== 1 ||
    typeof payloads[0] !== "string" ||
    Buffer.byteLength(payloads[0], "utf8") > 65536 ||
    files.length > MAX_ATTACHMENTS ||
    files.some((file) => !(file instanceof File))
  )
    throw new ContentError(400, "اطلاعات فرم یا تعداد فایل‌ها معتبر نیست.");
  try {
    return {
      payload: JSON.parse(payloads[0]) as unknown,
      files: files as File[],
    };
  } catch {
    throw new ContentError(400, "فرمت اطلاعات فرم معتبر نیست.");
  }
}
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request))
      return json({ error: "درخواست معتبر نیست." }, 403);
    if (!(await consumeInboundLimit("global", 100)))
      return json(
        { error: "تعداد درخواست‌ها بیش از حد مجاز است؛ بعداً تلاش کنید." },
        429,
      );
    const { payload, files } = await readForm(request);
    const message = await saveInbound(parseInbound(payload), files);
    if (message.sms?.state === "pending") {
      try {
        after(async () => {
          try {
            await dispatchSms(String(message._id));
          } catch {
            /* Pending is durable for a later retry. */
          }
        });
      } catch {
        /* Outside a supported request context: retain pending for retry. */
      }
    }
    return json({ ok: true }, 201);
  } catch (error) {
    return contentError(error);
  }
}
