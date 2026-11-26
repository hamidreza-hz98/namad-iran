import { z } from "zod";
import { connectDatabase } from "@/lib/db/connect";
import { Banner } from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { ContentError } from "./taxonomy";
import { safeExternalUrl } from "./safe-links";
export function safeBannerLink(value: string) {
  if (!value) return "";
  if (
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\\u0000-\u0020\u007f]/u.test(value)
  ) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded.startsWith("//") || /[\\\u0000-\u001f\u007f]/u.test(decoded))
        return "";
      const url = new URL(value, "https://namad.invalid");
      if (url.origin === "https://namad.invalid") return value;
    } catch {}
  }
  return safeExternalUrl(value);
}
const schema = z
  .object({
    title: z.string().trim().min(1).max(200),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u),
    body: z.string().trim().max(1000),
    link: z
      .string()
      .trim()
      .max(2048)
      .refine(
        (v) => !v || !!safeBannerLink(v),
        "پیوند داخلی یا HTTPS معتبر وارد کنید.",
      ),
    image: z.string().regex(/^(?:[a-f0-9]{24})?$/i),
    status: z.enum(["draft", "published", "inactive"]),
    order: z.number().int().min(0).max(1000000),
    updatedAt: z.string().optional(),
  })
  .strict();
export function parseBanner(input: unknown) {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "اطلاعات بنر معتبر نیست.", fields);
  }
  return result.data;
}
type Input = z.infer<typeof schema>;
function dto(item: {
  _id: unknown;
  title: string;
  slug: string;
  body?: string;
  link?: string;
  image?: unknown;
  status: string;
  order: number;
  updatedAt: Date;
}) {
  return {
    id: String(item._id),
    title: item.title,
    slug: item.slug,
    body: item.body || "",
    link: item.link || "",
    image: item.image ? String(item.image) : "",
    status: item.status,
    order: item.order,
    updatedAt: item.updatedAt,
  };
}
export async function listBanners(page: number, publicOnly = false) {
  await connectDatabase();
  const filter = publicOnly ? { status: "published" } : {};
  const limit = publicOnly ? 8 : 12;
  const [items, total] = await Promise.all([
    Banner.find(filter)
      .sort({ order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Banner.countDocuments(filter),
  ]);
  return { items: items.map(dto), total, page, limit };
}
export async function saveBanner(input: Input, id?: string) {
  await connectDatabase();
  if (
    input.image &&
    !(await Media.exists({ _id: input.image, isPublic: true }))
  )
    throw new ContentError(400, "تصویر انتخاب‌شده عمومی یا معتبر نیست.", {
      image: "تصویر عمومی انتخاب کنید.",
    });
  const { updatedAt, image, ...fields } = input;
  try {
    if (!id)
      return await Banner.create({ ...fields, ...(image ? { image } : {}) });
    if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
      throw new ContentError(409, "نسخه بنر معتبر نیست.");
    const item = await Banner.findOneAndUpdate(
      { _id: id, updatedAt: new Date(updatedAt) },
      {
        $set: { ...fields, ...(image ? { image } : {}) },
        ...(!image ? { $unset: { image: 1 } } : {}),
      },
      { returnDocument: "after", runValidators: true },
    );
    if (!item) throw new ContentError(409, "بنر تغییر کرده یا حذف شده است.");
    return item;
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "نشانی بنر تکراری است.", {
        slug: "نشانی تکراری است.",
      });
    throw error;
  }
}
export async function removeBanner(id: string, updatedAt: string) {
  await connectDatabase();
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
    throw new ContentError(409, "نسخه بنر معتبر نیست.");
  const result = await Banner.deleteOne({
    _id: id,
    updatedAt: new Date(updatedAt),
  });
  if (!result.deletedCount)
    throw new ContentError(409, "بنر تغییر کرده یا حذف شده است.");
}
