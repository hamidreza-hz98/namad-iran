import { adminListFilter, type AdminListFilters } from "./admin-list-filter";
import { searchTokens } from "./search-normalize";
import { z } from "zod";
import mongoose from "mongoose";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Message,
} from "@/lib/db/models";
import { connectDatabase } from "@/lib/db/connect";
import { Media } from "@/lib/media/model";
import { ContentError, effectiveSeo } from "./taxonomy";

export const catalogTypes = ["categories", "industries"] as const;
export type CatalogType = (typeof catalogTypes)[number];
export function isCatalogType(value: string): value is CatalogType {
  return catalogTypes.includes(value as CatalogType);
}
const image = z
  .string()
  .refine((v) => !v || /^[a-f0-9]{24}$/i.test(v), "تصویر معتبر نیست.");
const schema = z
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
      .max(160)
      .regex(
        /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u,
        "نشانی باید از حروف و اعداد با خط تیره تشکیل شود.",
      ),
    description: z.string().trim().max(6000, "توضیح بیش از حد طولانی است."),
    status: z.enum(["draft", "published", "inactive"], {
      error: "وضعیت معتبر نیست.",
    }),
    order: z.number().int("ترتیب باید عدد صحیح باشد.").min(0).max(1000000),
    image,
    motionVariant: z.enum(["box", "cylinder", "pouch"]).default("box"),
    seo: z
      .object({
        title: z.string().trim().max(160),
        description: z.string().trim().max(320),
        shareImage: image,
      })
      .strict(),
    updatedAt: z.string().optional(),
  })
  .strict();
export type CatalogInput = z.infer<typeof schema>;
export function parseCatalog(value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "اطلاعات واردشده معتبر نیست.", fields);
  }
  return result.data;
}
function model(type: CatalogType) {
  return type === "categories" ? Category : Industry;
}
type CatalogDocument = {
  _id: unknown;
  title: string;
  slug: string;
  description?: string;
  status: string;
  order: number;
  image?: unknown;
  motionVariant?: "box" | "cylinder" | "pouch";
  updatedAt: Date;
  seo?: { title?: string; description?: string; shareImage?: unknown };
};
function dto(item: CatalogDocument) {
  return {
    id: String(item._id),
    title: item.title,
    slug: item.slug,
    description: item.description || "",
    status: item.status,
    order: item.order,
    image: item.image ? String(item.image) : "",
    motionVariant: item.motionVariant || "box",
    updatedAt: item.updatedAt,
    seo: {
      title: item.seo?.title || "",
      description: item.seo?.description || "",
      shareImage: item.seo?.shareImage ? String(item.seo.shareImage) : "",
    },
    effectiveSeo: effectiveSeo(item.title, item.seo),
  };
}
export async function listCatalog(
  type: CatalogType,
  page: number,
  published = false,
  filters?: AdminListFilters,
) {
  await connectDatabase();
  const filter = published ? { status: "published" } : adminListFilter(filters);
  const limit = 12;
  const [items, total] = await Promise.all([
    model(type)
      .find(filter)
      .sort({ order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    model(type).countDocuments(filter),
  ]);
  return { items: items.map(dto), page, total, limit };
}
export async function getPublishedCategory(slug: string) {
  if (slug.length > 160 || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug))
    return null;
  await connectDatabase();
  const item = await Category.findOne({ slug, status: "published" }).lean();
  return item ? dto(item) : null;
}
export async function getPublishedIndustry(slug: string) {
  if (slug.length > 160 || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug))
    return null;
  await connectDatabase();
  const item = await Industry.findOne({ slug, status: "published" }).lean();
  return item ? dto(item) : null;
}
export async function industryJourney(id: string, page: number) {
  await connectDatabase();
  const categories = await Category.find({ status: "published" }).distinct(
    "_id",
  );
  const filter = {
    status: "published",
    industries: id,
    $or: [{ category: null }, { category: { $in: categories } }],
  };
  const models = [Product, Project, Service];
  const results = await Promise.all(
    models.map(async (model) => {
      const [items, total] = await Promise.all([
        model
          .find(filter)
          .select("title slug shortDescription featuredImage images")
          .sort({ order: 1, _id: 1 })
          .skip((page - 1) * 12)
          .limit(12)
          .lean(),
        model.countDocuments(filter),
      ]);
      return {
        items: items.map((item) => ({
          id: String(item._id),
          title: item.title as string,
          slug: item.slug as string,
          shortDescription: (item.shortDescription || "") as string,
          image: item.featuredImage ? String(item.featuredImage) : "",
        })),
        total,
      };
    }),
  );
  return results;
}
export async function categoryJourney(id: string, page: number) {
  await connectDatabase();
  if (
    !mongoose.isValidObjectId(id) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 1000
  )
    return [];
  const filter = {
    status: "published",
    category: new mongoose.Types.ObjectId(id),
  };
  return Promise.all(
    [Product, Project, Service].map(async (model) => {
      const [items, total] = await Promise.all([
        model
          .find(filter)
          .select("title slug shortDescription featuredImage")
          .sort({ order: 1, _id: 1 })
          .skip((page - 1) * 12)
          .limit(12)
          .lean(),
        model.countDocuments(filter),
      ]);
      return {
        total,
        items: items.map((item) => ({
          id: String(item._id),
          title: item.title as string,
          slug: item.slug as string,
          shortDescription: (item.shortDescription || "") as string,
          image: item.featuredImage ? String(item.featuredImage) : "",
          score: 0,
        })),
      };
    }),
  );
}
export async function saveCatalog(
  type: CatalogType,
  data: CatalogInput,
  id?: string,
) {
  await connectDatabase();
  for (const [key, value] of [
    ["image", data.image],
    ["seo.shareImage", data.seo.shareImage],
  ])
    if (value && !(await Media.exists({ _id: value, isPublic: true })))
      throw new ContentError(400, "تصویر انتخاب‌شده موجود یا عمومی نیست.", {
        [key]: "تصویر عمومی معتبر انتخاب کنید.",
      });
  const fields = {
    title: data.title,
    slug: data.slug,
    description: data.description,
    searchTokens: searchTokens(data.title, data.description),
    status: data.status,
    order: data.order,
    ...(type === "categories" ? { motionVariant: data.motionVariant } : {}),
    ...(data.image ? { image: data.image } : {}),
    seo: {
      title: data.seo.title,
      description: data.seo.description,
      ...(data.seo.shareImage ? { shareImage: data.seo.shareImage } : {}),
    },
  };
  try {
    if (!id) return await model(type).create(fields);
    if (!data.updatedAt || Number.isNaN(Date.parse(data.updatedAt)))
      throw new ContentError(409, "نسخه رکورد معتبر نیست؛ صفحه را تازه کنید.");
    const result = await model(type).findOneAndUpdate(
      { _id: id, updatedAt: new Date(data.updatedAt) },
      { $set: fields, ...(!data.image ? { $unset: { image: 1 } } : {}) },
      { returnDocument: "after", runValidators: true },
    );
    if (!result)
      throw new ContentError(
        409,
        "رکورد حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
      );
    return result;
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "این نشانی قبلاً استفاده شده است.", {
        slug: "نشانی تکراری است.",
      });
    throw error;
  }
}
export async function removeCatalog(
  type: CatalogType,
  id: string,
  updatedAt: string,
) {
  await connectDatabase();
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
    throw new ContentError(409, "نسخه رکورد معتبر نیست.");
  const oid = new mongoose.Types.ObjectId(id);
  const checks =
    type === "categories"
      ? await Promise.all(
          [Product, Project, Service].map((m) => m.exists({ category: oid })),
        )
      : await Promise.all(
          [Product, Project, Service]
            .map((m) => m.exists({ industries: oid }))
            .concat([Message.exists({ industry: oid })]),
        );
  if (checks.some(Boolean))
    throw new ContentError(
      409,
      "این مورد در محتوا استفاده شده و قابل حذف نیست.",
    );
  const result = await model(type).deleteOne({
    _id: id,
    updatedAt: new Date(updatedAt),
  });
  if (!result.deletedCount)
    throw new ContentError(
      409,
      "رکورد حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
    );
}
