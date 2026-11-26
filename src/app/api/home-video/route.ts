import { NextRequest } from "next/server";
import { connectDatabase } from "@/lib/db/connect";
import { HomeVideo } from "@/lib/video/model";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    await connectDatabase();
    const item = await HomeVideo.findOne({ key: "home", published: true })
      .select("+data")
      .lean();
    if (!item?.data) return new Response(null, { status: 404 });
    const bytes = Buffer.isBuffer(item.data)
      ? item.data
      : Buffer.from(item.data.buffer);
    const size = bytes.length;
    const headers = new Headers({
      "Content-Type": "video/mp4",
      "X-Content-Type-Options": "nosniff",
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-store",
    });
    const range = request.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!match || (!match[1] && !match[2]))
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      const suffix = !match[1];
      if (
        suffix &&
        (!Number.isSafeInteger(Number(match[2])) || Number(match[2]) < 1)
      )
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      const start = suffix
          ? Math.max(0, size - Number(match[2]))
          : Number(match[1]),
        end = suffix
          ? size - 1
          : match[2]
            ? Math.min(Number(match[2]), size - 1)
            : size - 1;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start >= size ||
        end < start
      )
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${size}` },
        });
      headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
      headers.set("Content-Length", String(end - start + 1));
      return new Response(new Uint8Array(bytes.subarray(start, end + 1)), {
        status: 206,
        headers,
      });
    }
    headers.set("Content-Length", String(size));
    return new Response(new Uint8Array(bytes), { headers });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
