import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin, boundedBody } from "@/lib/media/http";
import { safeFilename } from "@/lib/media/service";
import { connectDatabase } from "@/lib/db/connect";
import { HomeVideo } from "@/lib/video/model";
import {
  MAX_VIDEO_INPUT,
  optimizeVideo,
  VideoInputError,
} from "@/lib/video/processing";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    await connectDatabase();
    const video = await HomeVideo.findOne({ key: "home" }).lean();
    return json({
      video: video
        ? {
            filename: video.filename,
            size: video.size,
            published: video.published,
          }
        : null,
    });
  } catch {
    return json({ error: "دریافت ویدئو ممکن نشد." }, 503);
  }
}
export async function POST(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const type = request.headers.get("content-type") || "";
  if (!["video/mp4", "video/webm"].includes(type))
    return json({ error: "فقط ویدئوی MP4 و WebM مجاز است." }, 400);
  const data = await boundedBody(request, MAX_VIDEO_INPUT);
  if (!data) return json({ error: "فایل یا حجم درخواست معتبر نیست." }, 400);
  try {
    const result = await optimizeVideo(data, type);
    await connectDatabase();
    await HomeVideo.findOneAndUpdate(
      { key: "home" },
      {
        $set: {
          data: result,
          size: result.length,
          filename: safeFilename(request.headers.get("x-filename") || "video"),
          published: false,
        },
      },
      { upsert: true, runValidators: true },
    );
    return json({ ok: true }, 201);
  } catch (error) {
    return error instanceof VideoInputError
      ? json({ error: error.message }, 400)
      : json({ error: "ذخیره ویدئو ممکن نشد." }, 503);
  }
}
export async function PATCH(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const body = await boundedBody(request, 1024);
  if (!body) return json({ error: "درخواست معتبر نیست." }, 400);
  try {
    const input = JSON.parse(body.toString("utf8"));
    if (typeof input.published !== "boolean" || Object.keys(input).length !== 1)
      return json({ error: "درخواست معتبر نیست." }, 400);
    await connectDatabase();
    const result = await HomeVideo.updateOne(
      { key: "home" },
      { $set: { published: input.published } },
    );
    return result.matchedCount
      ? json({ ok: true })
      : json({ error: "ویدئو پیدا نشد." }, 404);
  } catch {
    return json({ error: "تغییر وضعیت ممکن نشد." }, 503);
  }
}
export async function DELETE(request: NextRequest) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  try {
    await connectDatabase();
    await HomeVideo.deleteOne({ key: "home" });
    return json({ ok: true });
  } catch {
    return json({ error: "حذف ویدئو ممکن نشد." }, 503);
  }
}
