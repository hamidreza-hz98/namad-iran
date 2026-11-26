import { adminListFilter, type AdminListFilters } from "./admin-list-filter";
import { searchTokens } from "./search-normalize";
import { z } from "zod";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Project,
  Service,
  Taxonomy,
} from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { ContentError, effectiveSeo } from "./taxonomy";
import { productSchema, validateRefs } from "./products";

const portfolioSchema = productSchema
  .extend({
    problem: z.string().trim().max(6000),
    solution: z.string().trim().max(6000),
    result: z.string().trim().max(6000),
    services: z
      .array(z.string().regex(/^[a-f0-9]{24}$/i))
      .max(30)
      .refine((ids) => new Set(ids).size === ids.length, "خدمت تکراری است."),
  })
  .strict();
type Input = z.infer<typeof portfolioSchema>;
export function parsePortfolio(value: unknown) {
  const result = portfolioSchema.safeParse(value);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "اطلاعات نمونه‌کار معتبر نیست.", fields);
  }
  return result.data;
}
type PortfolioRecord = {
  _id: unknown;
  title: string;
  slug: string;
  shortDescription?: string;
  description?: string;
  category?: unknown;
  industries?: unknown[];
  packagingTypes?: unknown[];
  applications?: unknown[];
  materials?: unknown[];
  printTechniques?: unknown[];
  services?: unknown[];
  images?: unknown[];
  featuredImage?: unknown;
  badges?: string[];
  problem?: string;
  solution?: string;
  result?: string;
  status: string;
  order: number;
  featured?: boolean;
  catalogColor?: string;
  catalogMaterial?: string;
  updatedAt: Date;
  seo?: { title?: string; description?: string; shareImage?: unknown };
};
function dto(item: PortfolioRecord) {
  const ids = (items?: unknown[]) => (items || []).map(String);
  return {
    id: String(item._id),
    title: item.title,
    slug: item.slug,
    shortDescription: item.shortDescription || "",
    description: item.description || "",
    category: item.category ? String(item.category) : "",
    industries: ids(item.industries),
    packagingTypes: ids(item.packagingTypes),
    applications: ids(item.applications),
    materials: ids(item.materials),
    printTechniques: ids(item.printTechniques),
    services: ids(item.services),
    images: ids(item.images),
    featuredImage: item.featuredImage ? String(item.featuredImage) : "",
    badges: item.badges || [],
    problem: item.problem || "",
    solution: item.solution || "",
    result: item.result || "",
    status: item.status,
    order: item.order,
    featured: !!item.featured,
    catalogColor: /^#[0-9a-fA-F]{6}$/.test(item.catalogColor || "")
      ? item.catalogColor!
      : "#243e35",
    catalogMaterial:
      item.catalogMaterial === "metallic"
        ? ("metallic" as const)
        : ("matte" as const),
    updatedAt: item.updatedAt,
    seo: {
      title: item.seo?.title || "",
      description: item.seo?.description || "",
      shareImage: item.seo?.shareImage ? String(item.seo.shareImage) : "",
    },
    effectiveSeo: effectiveSeo(item.title, item.seo),
  };
}
export async function getAdminPortfolio(id: string) {
  await connectDatabase();
  const item = await Project.findById(id).lean();
  return item ? dto(item) : null;
}
export async function savePortfolio(data: Input, id?: string) {
  await connectDatabase();
  await validateRefs(data);
  if (
    (await Service.countDocuments({
      _id: { $in: data.services },
      ...(data.status === "published" ? { status: "published" } : {}),
    })) !== data.services.length
  )
    throw new ContentError(400, "خدمت انتخاب‌شده معتبر نیست.", {
      services: "خدمت موجود و منتشرشده انتخاب کنید.",
    });
  const { updatedAt, seo, category, featuredImage, ...rest } = data;
  const fields = {
    ...rest,
    searchTokens: searchTokens(
      data.title,
      data.shortDescription,
      data.description,
    ),
    seo: {
      title: seo.title,
      description: seo.description,
      ...(seo.shareImage ? { shareImage: seo.shareImage } : {}),
    },
    ...(category ? { category } : {}),
    ...(featuredImage ? { featuredImage } : {}),
  };
  try {
    if (!id) return await Project.create(fields);
    if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
      throw new ContentError(409, "نسخه نمونه‌کار معتبر نیست.");
    const unset = {
      ...(!category ? { category: 1 } : {}),
      ...(!featuredImage ? { featuredImage: 1 } : {}),
    };
    const result = await Project.findOneAndUpdate(
      { _id: id, updatedAt: new Date(updatedAt) },
      { $set: fields, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { returnDocument: "after", runValidators: true },
    );
    if (!result)
      throw new ContentError(
        409,
        "نمونه‌کار حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
      );
    return result;
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "نشانی نمونه‌کار تکراری است.", {
        slug: "این نشانی قبلاً استفاده شده است.",
      });
    throw error;
  }
}
export async function removePortfolio(id: string, updatedAt: string) {
  await connectDatabase();
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
    throw new ContentError(409, "نسخه نمونه‌کار معتبر نیست.");
  const result = await Project.deleteOne({
    _id: id,
    updatedAt: new Date(updatedAt),
  });
  if (!result.deletedCount)
    throw new ContentError(
      409,
      "نمونه‌کار حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
    );
}
export async function listPortfolio(
  page: number,
  published = false,
  featured = false,
  filters?: AdminListFilters,
) {
  await connectDatabase();
  const filter: Record<string, unknown> = published
    ? { status: "published" }
    : adminListFilter(filters);
  if (featured) filter.featured = true;
  if (published) {
    const ids = await Category.find({ status: "published" }).distinct("_id");
    filter.$or = [{ category: null }, { category: { $in: ids } }];
  }
  const limit = featured ? 6 : 12;
  const [items, total] = await Promise.all([
    Project.find(filter)
      .sort({ order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Project.countDocuments(filter),
  ]);
  return { items: items.map(dto), page, total, limit };
}
export async function publicPortfolio(slug: string) {
  if (slug.length > 160 || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug))
    return null;
  await connectDatabase();
  const item = await Project.findOne({ slug, status: "published" }).lean();
  if (
    !item ||
    (item.category &&
      !(await Category.exists({ _id: item.category, status: "published" })))
  )
    return null;
  const [category, industries, attributes, services, media] = await Promise.all(
    [
      item.category
        ? Category.findOne({ _id: item.category, status: "published" })
            .select("title slug")
            .lean()
        : null,
      Industry.find({
        _id: { $in: item.industries || [] },
        status: "published",
      })
        .select("title")
        .lean(),
      Taxonomy.find({
        _id: {
          $in: [
            ...(item.packagingTypes || []),
            ...(item.applications || []),
            ...(item.materials || []),
            ...(item.printTechniques || []),
          ],
        },
        status: "published",
      })
        .select("title kind")
        .lean(),
      Service.find({ _id: { $in: item.services || [] }, status: "published" })
        .select("title")
        .lean(),
      Media.find({ _id: { $in: item.images || [] }, isPublic: true })
        .select("alt")
        .lean(),
    ],
  );
  return {
    ...dto(item),
    categoryInfo: category
      ? { title: category.title as string, slug: category.slug as string }
      : null,
    industryNames: industries.map((i) => i.title as string),
    attributes: attributes.map((i) => ({
      title: i.title as string,
      kind: i.kind as string,
    })),
    serviceNames: services.map((i) => i.title as string),
    media: media.map((i) => ({
      id: String(i._id),
      alt: (i.alt || "") as string,
    })),
  };
}
export async function portfolioServices() {
  await connectDatabase();
  const services = await Service.find({ status: "published" })
    .sort({ order: 1, _id: 1 })
    .select("title")
    .limit(500)
    .lean();
  return services.map((item) => ({
    id: String(item._id),
    title: item.title as string,
  }));
}
