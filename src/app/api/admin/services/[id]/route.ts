import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import { invalidateProducts } from "@/lib/content/product-cache";
import {
  getAdminService,
  parseService,
  removeService,
  saveService,
} from "@/lib/content/services";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const service = await getAdminService(id);
    return service ? json(service) : json({ error: "خدمت پیدا نشد." }, 404);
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
    const service = await saveService(
      parseService(await readContentJson(request)),
      id,
    );
    invalidateProducts();
    return json({ id: String(service._id) });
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
      return json({ error: "نسخه خدمت معتبر نیست." }, 400);
    await removeService(id, body.updatedAt);
    invalidateProducts();
    return json({ ok: true });
  } catch (error) {
    return contentError(error);
  }
}
