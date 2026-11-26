import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError } from "@/lib/content/http";
import { Message } from "@/lib/db/models";
import { connectDatabase } from "@/lib/db/connect";
import { dispatchSms, publicSms } from "@/lib/sms/service";
export const runtime = "nodejs";
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    await connectDatabase();
    const existing = await Message.findById(id).select("sms").lean();
    if (!existing) return json({ error: "پیام پیدا نشد." }, 404);
    if (!existing.sms)
      return json(
        { error: "برای پیام‌های قدیمی اعلان خودکار ایجاد نشده است." },
        409,
      );
    await dispatchSms(id);
    const item = await Message.findById(id).select("sms").lean();
    return json({ sms: publicSms(item?.sms) });
  } catch (error) {
    return contentError(error);
  }
}
