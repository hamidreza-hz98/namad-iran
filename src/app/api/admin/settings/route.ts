import { NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { contentError, readContentJson } from "@/lib/content/http";
import {
  parseSettings,
  readSettings,
  saveSettings,
} from "@/lib/content/settings";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    return json(await readSettings());
  } catch (error) {
    return contentError(error);
  }
}
export async function PUT(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  try {
    await saveSettings(
      parseSettings(await readContentJson(request, 512 * 1024)),
    );
    revalidateTag("public-settings", { expire: 0 });
    return json(await readSettings());
  } catch (error) {
    return contentError(error);
  }
}
