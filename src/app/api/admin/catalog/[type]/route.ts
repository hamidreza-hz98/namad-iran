import { parseAdminListFilters } from "@/lib/content/admin-list-filter";
import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { contentError, readContentJson } from "@/lib/content/http";
import { invalidateProducts } from "@/lib/content/product-cache";
import {
  isCatalogType,
  listCatalog,
  parseCatalog,
  saveCatalog,
} from "@/lib/content/catalog";
export const runtime = "nodejs";
type Context = { params: Promise<{ type: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { type } = await params;
  const page = request.nextUrl.searchParams.get("page") || "1";
  const filters = parseAdminListFilters(request.nextUrl.searchParams);
  if (!filters) return json({ error: "فیلتر معتبر نیست." }, 400);
  if (!isCatalogType(type)) return json({ error: "نوع معتبر نیست." }, 404);
  if (!/^[1-9]\d{0,3}$/.test(page))
    return json({ error: "صفحه معتبر نیست." }, 400);
  try {
    return json(await listCatalog(type, Number(page), false, filters));
  } catch (error) {
    return contentError(error);
  }
}
export async function POST(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { type } = await params;
  if (!isCatalogType(type)) return json({ error: "نوع معتبر نیست." }, 404);
  try {
    const result = await saveCatalog(
      type,
      parseCatalog(await readContentJson(request)),
    );
    invalidateProducts();
    return json({ id: String(result._id) }, 201);
  } catch (error) {
    return contentError(error);
  }
}
