import mongoose from "mongoose";
import sharp from "sharp";
import { connectDatabase } from "@/lib/db/connect";
import {
  Banner,
  Category,
  Industry,
  Product,
  Project,
  Service,
  SiteSettings,
  Taxonomy,
} from "@/lib/db/models";
import { Media } from "./model";

export const MAX_INPUT_BYTES = 8 * 1024 * 1024;
const MAX_VARIANT_BYTES = 4 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;
export const sizes = { thumb: 360, medium: 960, large: 1920 } as const;
export class MediaInputError extends Error {}
export class MediaInUseError extends Error {}
function fileType(bytes: Buffer) {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  )
    return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  )
    return "image/png";
  if (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  return null;
}
export function safeFilename(input: string) {
  const base = input
    .split(/[\\/]/)
    .pop()
    ?.replace(/[\x00-\x1f\x7f]/g, "")
    .trim()
    .slice(0, 180);
  return base || "image";
}
export function validId(id: string) {
  return /^[a-f0-9]{24}$/i.test(id);
}
export async function processImage(bytes: Buffer) {
  const type = fileType(bytes);
  if (!type || bytes.length === 0 || bytes.length > MAX_INPUT_BYTES)
    throw new MediaInputError("نوع یا حجم تصویر مجاز نیست.");
  try {
    const options = {
      limitInputPixels: MAX_PIXELS,
      failOn: "warning" as const,
      sequentialRead: true,
    };
    const meta = await sharp(bytes, options).metadata();
    if (
      !meta.width ||
      !meta.height ||
      meta.width > 9000 ||
      meta.height > 9000 ||
      meta.width * meta.height > MAX_PIXELS ||
      (meta.pages ?? 1) > 1 ||
      !["jpeg", "png", "webp"].includes(meta.format || "")
    )
      throw new MediaInputError("ابعاد یا نوع تصویر مجاز نیست.");
    const variants = {} as Record<
      keyof typeof sizes,
      { data: Buffer; width: number; height: number; size: number }
    >;
    for (const [key, dimension] of Object.entries(sizes) as [
      keyof typeof sizes,
      number,
    ][]) {
      const { data, info } = await sharp(bytes, options)
        .rotate()
        .resize({
          width: dimension,
          height: dimension,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 78, effort: 4 })
        .toBuffer({ resolveWithObject: true });
      if (data.length > MAX_VARIANT_BYTES)
        throw new MediaInputError("تصویر پردازش‌شده بیش از حد بزرگ است.");
      variants[key] = {
        data,
        width: info.width,
        height: info.height,
        size: data.length,
      };
    }
    return { originalType: type, variants };
  } catch (error) {
    if (error instanceof MediaInputError) throw error;
    throw new MediaInputError("تصویر خراب است یا قابل پردازش نیست.");
  }
}
export async function createMedia(
  bytes: Buffer,
  filename: string,
  alt: string,
  claimedType?: string,
) {
  if (typeof alt !== "string" || alt.length > 300)
    throw new MediaInputError("متن جایگزین حداکثر ۳۰۰ نویسه است.");
  const result = await processImage(bytes);
  if (claimedType && claimedType !== result.originalType)
    throw new MediaInputError("نوع اعلام‌شده با محتوای تصویر مطابقت ندارد.");
  await connectDatabase();
  const item = await Media.create({
    filename: safeFilename(filename),
    alt: alt.trim(),
    ...result,
    isPublic: false,
  });
  return {
    id: String(item._id),
    filename: item.filename,
    alt: item.alt,
    isPublic: item.isPublic,
  };
}
export async function listMedia({
  q,
  type,
  from,
  to,
  page,
}: {
  q: string;
  type: string;
  from: string;
  to: string;
  page: number;
}) {
  await connectDatabase();
  const filter: Record<string, unknown> = {};
  if (q)
    filter.filename = {
      $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  if (type) filter.originalType = type;
  if (from || to)
    filter.createdAt = {
      ...(from ? { $gte: new Date(`${from}T00:00:00.000Z`) } : {}),
      ...(to
        ? {
            $lt: new Date(new Date(`${to}T00:00:00.000Z`).getTime() + 86400000),
          }
        : {}),
    };
  const limit = 18;
  const [items, total] = await Promise.all([
    Media.find(filter)
      .select("-variants.thumb.data -variants.medium.data -variants.large.data")
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Media.countDocuments(filter),
  ]);
  return {
    items: items.map((item) => ({
      id: String(item._id),
      filename: item.filename,
      originalType: item.originalType,
      alt: item.alt,
      isPublic: item.isPublic,
      createdAt: item.createdAt,
      variants: item.variants,
    })),
    total,
    page,
    limit,
  };
}
export async function referenced(id: string) {
  const objectId = new mongoose.Types.ObjectId(id);
  const checks = await Promise.all(
    [Category, Industry, Taxonomy, Product, Project, Service, Banner].map(
      (model) =>
        model.exists({
          $or: [
            { image: objectId },
            { images: objectId },
            { featuredImage: objectId },
            { "seo.shareImage": objectId },
          ],
        }),
    ),
  );
  if (checks.some(Boolean)) return true;
  const settings = await SiteSettings.findOne({ key: "site" })
    .select("staticSeo logos")
    .lean();
  if (
    (settings?.logos || []).some(
      (logo: { image?: unknown }) => String(logo.image || "") === id,
    )
  )
    return true;
  const value = settings?.staticSeo;
  const seoEntries =
    value instanceof Map
      ? Array.from(value.values())
      : Object.values(value || {});
  return seoEntries.some(
    (value) =>
      String((value as { shareImage?: unknown }).shareImage || "") === id,
  );
}
export async function deleteMedia(id: string) {
  await connectDatabase();
  if (await referenced(id))
    throw new MediaInUseError(
      "این تصویر در محتوا استفاده شده است و حذف نمی‌شود.",
    );
  return !!(await Media.deleteOne({ _id: id })).deletedCount;
}
