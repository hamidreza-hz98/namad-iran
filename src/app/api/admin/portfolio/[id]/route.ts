import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import {
  getAdminPortfolio,
  parsePortfolio,
  removePortfolio,
  savePortfolio,
} from "@/lib/content/portfolio";
import { invalidateProducts } from "@/lib/content/product-cache";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const item = await getAdminPortfolio(id);
    return item ? json(item) : json({ error: "نمونه‌کار پیدا نشد." }, 404);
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
    const item = await savePortfolio(
      parsePortfolio(await readContentJson(request)),
      id,
    );
    invalidateProducts();
    return json({ id: String(item._id) });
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
      return json({ error: "نسخه نمونه‌کار معتبر نیست." }, 400);
    await removePortfolio(id, body.updatedAt);
    invalidateProducts();
    return json({ ok: true });
  } catch (error) {
    return contentError(error);
  }
}
