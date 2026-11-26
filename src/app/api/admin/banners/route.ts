import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { contentError, readContentJson } from "@/lib/content/http";
import { parseBanner, listBanners, saveBanner } from "@/lib/content/banners";
import { revalidateTag } from "next/cache";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const page = request.nextUrl.searchParams.get("page") || "1";
    if (!/^[1-9]\d{0,3}$/.test(page))
      return json({ error: "صفحه معتبر نیست." }, 400);
    return json(await listBanners(Number(page)));
  } catch (error) {
    return contentError(error);
  }
}
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  try {
    const item = await saveBanner(parseBanner(await readContentJson(request)));
    revalidateTag("home-banners", { expire: 0 });
    return json({ id: String(item._id) }, 201);
  } catch (error) {
    return contentError(error);
  }
}
