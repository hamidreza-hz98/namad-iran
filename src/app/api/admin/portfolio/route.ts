import { parseAdminListFilters } from "@/lib/content/admin-list-filter";
import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { contentError, readContentJson } from "@/lib/content/http";
import {
  listPortfolio,
  parsePortfolio,
  portfolioServices,
  savePortfolio,
} from "@/lib/content/portfolio";
import { productChoices } from "@/lib/content/products";
import { invalidateProducts } from "@/lib/content/product-cache";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    if (request.nextUrl.searchParams.get("choices") === "1")
      return json({
        ...(await productChoices()),
        services: await portfolioServices(),
      });
    const page = request.nextUrl.searchParams.get("page") || "1";
    const filters = parseAdminListFilters(request.nextUrl.searchParams);
    if (!filters) return json({ error: "فیلتر معتبر نیست." }, 400);
    if (!/^[1-9]\d{0,3}$/.test(page))
      return json({ error: "صفحه معتبر نیست." }, 400);
    return json(await listPortfolio(Number(page), false, false, filters));
  } catch (error) {
    return contentError(error);
  }
}
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  try {
    const item = await savePortfolio(
      parsePortfolio(await readContentJson(request)),
    );
    invalidateProducts();
    return json({ id: String(item._id) }, 201);
  } catch (error) {
    return contentError(error);
  }
}
