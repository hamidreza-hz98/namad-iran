import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import { invalidateProducts } from "@/lib/content/product-cache";
import {
  getAdminProduct,
  parseProduct,
  removeProduct,
  saveProduct,
} from "@/lib/content/products";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const product = await getAdminProduct(id);
    return product ? json(product) : json({ error: "محصول پیدا نشد." }, 404);
  } catch (error) {
    return contentError(error);
  }
}
export async function PUT(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const product = await saveProduct(
      parseProduct(await readContentJson(request)),
      id,
    );
    invalidateProducts();
    return json({ id: String(product._id) });
  } catch (error) {
    return contentError(error);
  }
}
export async function DELETE(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const body = await readContentJson(request);
    if (
      !body ||
      typeof body !== "object" ||
      !("updatedAt" in body) ||
      typeof body.updatedAt !== "string" ||
      Object.keys(body).length !== 1
    )
      return json({ error: "نسخه محصول معتبر نیست." }, 400);
    await removeProduct(id, body.updatedAt);
    invalidateProducts();
    return json({ ok: true });
  } catch (error) {
    return contentError(error);
  }
}
