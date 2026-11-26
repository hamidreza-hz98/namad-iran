import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin, readUpload } from "@/lib/media/http";
import { createMedia, listMedia, MediaInputError } from "@/lib/media/service";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const p = request.nextUrl.searchParams;
    const q = (p.get("q") || "").trim();
    const type = p.get("type") || "";
    const from = p.get("from") || "";
    const to = p.get("to") || "";
    const rawPage = p.get("page") || "1";
    const validDate = (s: string) =>
      !s ||
      (/^\d{4}-\d{2}-\d{2}$/.test(s) &&
        !Number.isNaN(Date.parse(`${s}T00:00:00.000Z`)) &&
        new Date(`${s}T00:00:00.000Z`).toISOString().startsWith(s));
    if (
      q.length > 100 ||
      (type && !["image/jpeg", "image/png", "image/webp"].includes(type)) ||
      !validDate(from) ||
      !validDate(to) ||
      (from && to && from > to) ||
      !/^\d{1,4}$/.test(rawPage) ||
      Number(rawPage) < 1
    )
      return json({ error: "فیلترها معتبر نیستند." }, 400);
    return json(await listMedia({ q, type, from, to, page: Number(rawPage) }));
  } catch {
    return json({ error: "دریافت رسانه‌ها ممکن نشد." }, 503);
  }
}
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const upload = await readUpload(request);
  if (!upload) return json({ error: "فایل یا حجم درخواست معتبر نیست." }, 400);
  try {
    const result = await createMedia(
      Buffer.from(await upload.file.arrayBuffer()),
      upload.file.name,
      upload.alt,
      upload.file.type,
    );
    return json(result, 201);
  } catch (error) {
    return error instanceof MediaInputError
      ? json({ error: error.message }, 400)
      : json({ error: "ذخیره تصویر ممکن نشد." }, 503);
  }
}
