import { adminListFilter, type AdminListFilters } from "./admin-list-filter";
import { z } from "zod";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import { Product, Project, Service, Taxonomy } from "@/lib/db/models";
import { Media } from "@/lib/media/model";

export const taxonomyKinds = [
  "packagingType",
  "application",
  "material",
  "printTechnique",
] as const;
const slugPattern = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;
export const taxonomyInput = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "عنوان را وارد کنید.")
      .max(200, "عنوان طولانی است."),
    slug: z
      .string()
      .trim()
      .min(1, "نشانی را وارد کنید.")
      .max(160, "نشانی طولانی است.")
      .regex(
        slugPattern,
        "نشانی فقط شامل حروف، اعداد و خط تیره میان کلمات باشد.",
      ),
    kind: z.enum(taxonomyKinds, { error: "نوع ویژگی را انتخاب کنید." }),
    status: z.enum(["draft", "published", "inactive"], {
      error: "وضعیت معتبر نیست.",
    }),
    order: z
      .number()
      .int("ترتیب باید عدد صحیح باشد.")
      .min(0, "ترتیب نمی‌تواند منفی باشد.")
      .max(1000000, "ترتیب بیش از حد بزرگ است."),
    seo: z
      .object({
        title: z.string().trim().max(160, "عنوان سئو طولانی است."),
        description: z.string().trim().max(320, "توضیح سئو طولانی است."),
        shareImage: z
          .string()
          .refine((v) => !v || /^[a-f\d]{24}$/i.test(v), "تصویر معتبر نیست."),
      })
      .strict(),
    updatedAt: z.string().optional(),
  })
  .strict();
export type TaxonomyInput = z.infer<typeof taxonomyInput>;
export function effectiveSeo(
  title: string,
  seo?: { title?: string; description?: string },
) {
  return {
    title: seo?.title?.trim() || `${title} | نماد ایران`,
    description:
      seo?.description?.trim() || `آشنایی با ${title} در نماد ایران.`,
  };
}
export class ContentError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}
export function parseTaxonomy(data: unknown) {
  const parsed = taxonomyInput.safeParse(data);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "اطلاعات واردشده معتبر نیست.", fields);
  }
  return parsed.data;
}
export async function assertMedia(id: string) {
  if (id && !(await Media.exists({ _id: id, isPublic: true })))
    throw new ContentError(400, "تصویر انتخاب‌شده موجود یا عمومی نیست.", {
      "seo.shareImage": "تصویر عمومی معتبر انتخاب کنید.",
    });
}
export async function listTaxonomy(page: number, filters?: AdminListFilters) {
  await connectDatabase();
  const limit = 12;
  const filter = adminListFilter(filters);
  const [items, total] = await Promise.all([
    Taxonomy.find(filter)
      .sort({ order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Taxonomy.countDocuments(filter),
  ]);
  return {
    items: items.map((item) => ({
      id: String(item._id),
      title: item.title,
      slug: item.slug,
      kind: item.kind,
      status: item.status,
      order: item.order,
      updatedAt: item.updatedAt,
      seo: {
        title: item.seo?.title || "",
        description: item.seo?.description || "",
        shareImage: item.seo?.shareImage ? String(item.seo.shareImage) : "",
      },
      effectiveSeo: effectiveSeo(item.title, item.seo),
    })),
    total,
    page,
    limit,
  };
}
export async function saveTaxonomy(data: TaxonomyInput, id?: string) {
  await connectDatabase();
  await assertMedia(data.seo.shareImage);
  const fields = {
    title: data.title,
    slug: data.slug,
    kind: data.kind,
    status: data.status,
    order: data.order,
    seo: {
      title: data.seo.title,
      description: data.seo.description,
      ...(data.seo.shareImage ? { shareImage: data.seo.shareImage } : {}),
    },
  };
  try {
    if (!id) return await Taxonomy.create(fields);
    if (!data.updatedAt || Number.isNaN(Date.parse(data.updatedAt)))
      throw new ContentError(409, "نسخه رکورد معتبر نیست؛ صفحه را تازه کنید.");
    const existing = await Taxonomy.findById(id).lean();
    if (!existing) throw new ContentError(404, "رکورد پیدا نشد.");
    if (existing.kind !== data.kind && (await taxonomyInUse(id)))
      throw new ContentError(
        409,
        "ویژگی استفاده‌شده را نمی‌توان به نوع دیگری تغییر داد.",
      );
    const result = await Taxonomy.findOneAndUpdate(
      { _id: id, updatedAt: new Date(data.updatedAt) },
      { $set: fields },
      { returnDocument: "after", runValidators: true },
    );
    if (!result)
      throw new ContentError(
        409,
        "این رکورد تغییر کرده است؛ فهرست را تازه کنید.",
      );
    return result;
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "این نشانی برای این نوع ویژگی وجود دارد.", {
        slug: "این نشانی تکراری است.",
      });
    throw error;
  }
}
export async function taxonomyInUse(id: string) {
  const oid = new mongoose.Types.ObjectId(id);
  const conditions = {
    $or: [
      { packagingTypes: oid },
      { applications: oid },
      { materials: oid },
      { printTechniques: oid },
    ],
  };
  return (
    await Promise.all(
      [Product, Project, Service].map((m) => m.exists(conditions)),
    )
  ).some(Boolean);
}
export async function removeTaxonomy(id: string, updatedAt: string) {
  await connectDatabase();
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
    throw new ContentError(409, "نسخه رکورد معتبر نیست؛ صفحه را تازه کنید.");
  if (await taxonomyInUse(id))
    throw new ContentError(
      409,
      "این ویژگی در محتوا استفاده شده و قابل حذف نیست.",
    );
  const result = await Taxonomy.deleteOne({
    _id: id,
    updatedAt: new Date(updatedAt),
  });
  if (!result.deletedCount)
    throw new ContentError(
      409,
      "رکورد حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
    );
}
