import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth/service";
import { isSameOrigin, sessionCookieName } from "@/lib/auth/security";
import { json } from "@/lib/auth/http";
import { MAX_INPUT_BYTES } from "./service";
export async function requireAdmin(request: NextRequest, mutation = false) {
  try {
    if (mutation && !isSameOrigin(request))
      return json({ error: "درخواست نامعتبر است." }, 403);
    if (!(await authenticate(request.cookies.get(sessionCookieName)?.value)))
      return json({ error: "ابتدا وارد شوید." }, 401);
    return null;
  } catch {
    return json({ error: "سرویس موقتاً در دسترس نیست." }, 503);
  }
}
export async function boundedBody(request: Request, max: number) {
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > max)) return null;
  if (!request.body) return null;
  const reader = request.body.getReader();
  let size = 0;
  const chunks: Uint8Array[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return Buffer.concat(chunks, size);
  } catch {
    return null;
  }
}
export async function readUpload(request: NextRequest) {
  if (
    !/^multipart\/form-data\s*;/i.test(
      request.headers.get("content-type") || "",
    )
  )
    return null;
  const bytes = await boundedBody(request, MAX_INPUT_BYTES + 64 * 1024);
  if (!bytes) return null;
  try {
    const form = await new Request(request.url, {
      method: "POST",
      headers: { "content-type": request.headers.get("content-type")! },
      body: new Uint8Array(bytes),
    }).formData();
    const files = form.getAll("file");
    const alt = form.get("alt");
    if (
      files.length !== 1 ||
      !(files[0] instanceof File) ||
      files[0].size > MAX_INPUT_BYTES ||
      (alt !== null && typeof alt !== "string")
    )
      return null;
    return { file: files[0], alt: alt || "" };
  } catch {
    return null;
  }
}
