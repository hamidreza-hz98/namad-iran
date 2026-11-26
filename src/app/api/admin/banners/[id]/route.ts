import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import { parseBanner, removeBanner, saveBanner } from "@/lib/content/banners";
import { revalidateTag } from "next/cache";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function PUT(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const item = await saveBanner(
      parseBanner(await readContentJson(request)),
      id,
    );
    revalidateTag("home-banners", { expire: 0 });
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
      return json({ error: "نسخه معتبر نیست." }, 400);
    await removeBanner(id, body.updatedAt);
    revalidateTag("home-banners", { expire: 0 });
    return json({ ok: true });
  } catch (error) {
    return contentError(error);
  }
}
