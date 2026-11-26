import { NextResponse } from "next/server";
export function json(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function readLoginBody(request: Request) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    return null;
  if (!request.body) return null;
  const reader = request.body.getReader();
  let size = 0;
  const parts: Uint8Array[] = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4096) {
        await reader.cancel();
        return null;
      }
      parts.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const part of parts) {
      bytes.set(part, offset);
      offset += part.length;
    }
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (
      !data ||
      typeof data !== "object" ||
      !("username" in data) ||
      !("password" in data) ||
      typeof data.username !== "string" ||
      typeof data.password !== "string" ||
      data.username.length > 128 ||
      data.password.length > 256
    )
      return null;
    return { username: data.username, password: data.password };
  } catch {
    return null;
  }
}
