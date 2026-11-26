import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { connectDatabase } from "@/lib/db/connect";
import { Media } from "@/lib/media/model";
import { sizes, validId } from "@/lib/media/service";
export const runtime = "nodejs";
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; size: string }> },
) {
  const { id, size } = await params;
  if (!validId(id) || !Object.hasOwn(sizes, size))
    return new Response(null, { status: 404 });
  try {
    await connectDatabase();
    const item = await Media.findById(id)
      .select(`isPublic +variants.${size}.data variants.${size}.size`)
      .exec();
    if (!item)
      return new Response(null, {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    if (
      !item.isPublic &&
      !(await authenticate(request.cookies.get(sessionCookieName)?.value))
    )
      return new Response(null, {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    const data: Buffer | undefined = item.variants?.[size]?.data;
    if (!data)
      return new Response(null, {
        status: 404,
        headers: { "Cache-Control": "no-store" },
      });
    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(data.length),
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": item.isPublic
          ? "public, max-age=60, must-revalidate"
          : "private, no-store",
      },
    });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
