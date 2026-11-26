import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { boundedBody } from "@/lib/media/http";
import { ContentError } from "./taxonomy";
export async function readContentJson(request: NextRequest, maxBytes = 65536) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    throw new ContentError(400, "نوع درخواست معتبر نیست.");
  const body = await boundedBody(request, maxBytes);
  if (!body) throw new ContentError(400, "درخواست خالی یا بیش از حد بزرگ است.");
  try {
    return JSON.parse(body.toString("utf8")) as unknown;
  } catch {
    throw new ContentError(400, "فرمت درخواست معتبر نیست.");
  }
}
export function contentError(error: unknown) {
  return error instanceof ContentError
    ? json({ error: error.message, fields: error.fields }, error.status)
    : json({ error: "عملیات موقتاً در دسترس نیست." }, 503);
}
