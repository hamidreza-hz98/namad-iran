import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { cachedSearch } from "@/lib/content/search-cache";
import { searchTerms } from "@/lib/content/search-normalize";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") || "";
  if (!searchTerms(q).length) return json({ items: [], total: 0 });
  try {
    return json(await cachedSearch(q, 1, 6));
  } catch {
    return json({ error: "جست‌وجو موقتاً در دسترس نیست." }, 503);
  }
}
