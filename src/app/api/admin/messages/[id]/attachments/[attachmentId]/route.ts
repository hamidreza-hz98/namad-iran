import { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { json } from "@/lib/auth/http";
import { connectDatabase } from "@/lib/db/connect";
import { Message } from "@/lib/db/models";
import { MessageAttachment } from "@/lib/attachments/model";
export const runtime = "nodejs";
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attachmentId: string }> },
) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id, attachmentId } = await params;
  if (!validId(id) || !validId(attachmentId))
    return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    await connectDatabase();
    if (!(await Message.exists({ _id: id, attachments: attachmentId })))
      return json({ error: "پیوست پیدا نشد." }, 404);
    const file = await MessageAttachment.findOne({
      _id: attachmentId,
      messageId: id,
    })
      .select("+data contentType size")
      .exec();
    if (
      !file ||
      !file.data ||
      !["image/webp", "application/pdf"].includes(file.contentType)
    )
      return json({ error: "پیوست پیدا نشد." }, 404);
    const bytes: Buffer = file.data;
    const extension = file.contentType === "application/pdf" ? "pdf" : "webp";
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": file.contentType,
        "Content-Length": String(bytes.length),
        "Content-Disposition": `attachment; filename="attachment-${attachmentId}.${extension}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch {
    return json({ error: "دریافت فایل موقتاً در دسترس نیست." }, 503);
  }
}
