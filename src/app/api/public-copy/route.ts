import { getPublicSettings } from "@/lib/content/settings-cache";
export const dynamic = "force-dynamic";
export async function GET() {
  const { siteCopy } = await getPublicSettings();
  return Response.json(siteCopy, { headers: { "Cache-Control": "no-store" } });
}
