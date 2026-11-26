import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin, boundedBody } from "@/lib/media/http";
import { invalidateProducts } from "@/lib/content/product-cache";
import { Media } from "@/lib/media/model";
import {
  deleteMedia,
  MediaInUseError,
  validId,
  referenced,
} from "@/lib/media/service";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    return json({ error: "درخواست معتبر نیست." }, 400);
  const raw = await boundedBody(request, 4096);
  if (!raw) return json({ error: "درخواست معتبر نیست." }, 400);
  try {
    const body: unknown = JSON.parse(raw.toString("utf8"));
    if (!body || typeof body !== "object" || Array.isArray(body))
      return json({ error: "درخواست معتبر نیست." }, 400);
    const input = body as Record<string, unknown>;
    if (
      Object.keys(input).some((k) => !["alt", "isPublic"].includes(k)) ||
      (input.alt !== undefined &&
        (typeof input.alt !== "string" || input.alt.length > 300)) ||
      (input.isPublic !== undefined && typeof input.isPublic !== "boolean") ||
      !Object.keys(input).length
    )
      return json({ error: "اطلاعات معتبر نیست." }, 400);
    if (input.isPublic === false && (await referenced(id)))
      return json(
        { error: "این تصویر در محتوا استفاده شده است و خصوصی نمی‌شود." },
        409,
      );
    const changes = {
      ...(typeof input.alt === "string" ? { alt: input.alt.trim() } : {}),
      ...(typeof input.isPublic === "boolean"
        ? { isPublic: input.isPublic }
        : {}),
    };
    const updated = await Media.findByIdAndUpdate(
      id,
      { $set: changes },
      { returnDocument: "after", runValidators: true },
    )
      .select("filename alt isPublic")
      .lean();
    if (updated) invalidateProducts();
    return updated
      ? json({
          id: String(updated._id),
          alt: updated.alt,
          isPublic: updated.isPublic,
        })
      : json({ error: "تصویر پیدا نشد." }, 404);
  } catch {
    return json({ error: "ویرایش تصویر ممکن نشد." }, 503);
  }
}
export async function DELETE(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const deleted = await deleteMedia(id);
    if (deleted) invalidateProducts();
    return deleted
      ? json({ ok: true })
      : json({ error: "تصویر پیدا نشد." }, 404);
  } catch (error) {
    return error instanceof MediaInUseError
      ? json({ error: error.message }, 409)
      : json({ error: "حذف تصویر ممکن نشد." }, 503);
  }
}
