import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import { invalidateProducts } from "@/lib/content/product-cache";
import {
  isCatalogType,
  parseCatalog,
  removeCatalog,
  saveCatalog,
} from "@/lib/content/catalog";
export const runtime = "nodejs";
type Context = { params: Promise<{ type: string; id: string }> };
export async function PUT(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { type, id } = await params;
  if (!isCatalogType(type) || !validId(id))
    return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const record = await saveCatalog(
      type,
      parseCatalog(await readContentJson(request)),
      id,
    );
    invalidateProducts();
    return json({ id: String(record._id) });
  } catch (error) {
    return contentError(error);
  }
}
export async function DELETE(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { type, id } = await params;
  if (!isCatalogType(type) || !validId(id))
    return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const body = await readContentJson(request);
    if (
      !body ||
      typeof body !== "object" ||
      !("updatedAt" in body) ||
      typeof body.updatedAt !== "string" ||
      Object.keys(body).length !== 1
    )
      return json({ error: "نسخه رکورد معتبر نیست." }, 400);
    await removeCatalog(type, id, body.updatedAt);
    invalidateProducts();
    return json({ ok: true });
  } catch (error) {
    return contentError(error);
  }
}
