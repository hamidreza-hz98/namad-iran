import { adminListFilter, type AdminListFilters } from "./admin-list-filter";
import { searchTokens } from "./search-normalize";
import { z } from "zod";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Taxonomy,
  Message,
} from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { ContentError, effectiveSeo } from "./taxonomy";

const id = z.string().regex(/^[a-f0-9]{24}$/i, "شناسه معتبر نیست.");
const optionalId = z.union([id, z.literal("")]);
const ids = z
  .array(id)
  .max(30, "تعداد انتخاب‌ها بیش از حد مجاز است.")
  .refine(
    (values) => new Set(values).size === values.length,
    "موارد تکراری مجاز نیستند.",
  );
export const productSchema = z
  .object({
    title: z.string().trim().min(1, "عنوان را وارد کنید.").max(200),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(
        /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u,
        "نشانی فقط شامل حروف و اعداد با خط تیره باشد.",
      ),
    shortDescription: z.string().trim().max(500),
    description: z.string().trim().max(12000),
    category: optionalId,
    industries: ids,
    packagingTypes: ids,
    applications: ids,
    materials: ids,
    printTechniques: ids,
    images: ids.max(12, "حداکثر ۱۲ تصویر مجاز است."),
    featuredImage: optionalId,
    badges: z.array(z.string().trim().min(1).max(40)).max(10),
    catalogColor: z
      .string()
      .regex(/^#[0-9a-fA-F]{6}$/)
      .default("#243e35"),
    catalogMaterial: z.enum(["matte", "metallic"]).default("matte"),
    status: z.enum(["draft", "published", "inactive"]),
    order: z.number().int().min(0).max(1000000),
    featured: z.boolean(),
    seo: z
      .object({
        title: z.string().trim().max(160),
        description: z.string().trim().max(320),
        shareImage: optionalId,
      })
      .strict(),
    updatedAt: z.string().optional(),
  })
  .strict();
export type ProductInput = z.infer<typeof productSchema>;
export function parseProduct(value: unknown) {
  const result = productSchema.safeParse(value);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "اطلاعات محصول معتبر نیست.", fields);
  }
  return result.data;
}
type RecordDto = {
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
  images?: unknown[];
  featuredImage?: unknown;
  badges?: string[];
  status: string;
  order: number;
  featured?: boolean;
  catalogColor?: string;
  catalogMaterial?: string;
  updatedAt: Date;
  seo?: { title?: string; description?: string; shareImage?: unknown };
};
function dto(item: RecordDto) {
  const arr = (values?: unknown[]) => (values || []).map(String);
  return {
    id: String(item._id),
    title: item.title,
    slug: item.slug,
    shortDescription: item.shortDescription || "",
    description: item.description || "",
    category: item.category ? String(item.category) : "",
    industries: arr(item.industries),
    packagingTypes: arr(item.packagingTypes),
    applications: arr(item.applications),
    materials: arr(item.materials),
    printTechniques: arr(item.printTechniques),
    images: arr(item.images),
    featuredImage: item.featuredImage ? String(item.featuredImage) : "",
    badges: item.badges || [],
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
export async function getAdminProduct(id: string) {
  await connectDatabase();
  const item = await Product.findById(id).lean();
  return item ? dto(item) : null;
}
export async function validateRefs(data: ProductInput) {
  const visible = data.status === "published" ? { status: "published" } : {};
  if (
    data.category &&
    !(await Category.exists({ _id: data.category, ...visible }))
  )
    throw new ContentError(400, "دسته‌بندی معتبر نیست.", {
      category: "دسته موجود و در صورت انتشار، منتشرشده انتخاب کنید.",
    });
  if (data.featuredImage && !data.images.includes(data.featuredImage))
    throw new ContentError(400, "تصویر شاخص باید در گالری باشد.", {
      featuredImage: "ابتدا تصویر شاخص را به گالری اضافه کنید.",
    });
  const imageIds = [
    ...new Set([...data.images, data.seo.shareImage].filter(Boolean)),
  ];
  if (
    imageIds.length &&
    (await Media.countDocuments({ _id: { $in: imageIds }, isPublic: true })) !==
      imageIds.length
  )
    throw new ContentError(400, "یکی از تصاویر موجود یا عمومی نیست.", {
      images: "تصاویر عمومی معتبر انتخاب کنید.",
    });
  if (
    (await Industry.countDocuments({
      _id: { $in: data.industries },
      ...visible,
    })) !== data.industries.length
  )
    throw new ContentError(400, "صنعت انتخاب‌شده معتبر نیست.", {
      industries: "صنایع معتبر انتخاب کنید.",
    });
  for (const [field, kind] of [
    ["packagingTypes", "packagingType"],
    ["applications", "application"],
    ["materials", "material"],
    ["printTechniques", "printTechnique"],
  ] as const)
    if (
      (await Taxonomy.countDocuments({
        _id: { $in: data[field] },
        kind,
        ...visible,
      })) !== data[field].length
    )
      throw new ContentError(400, "یکی از ویژگی‌ها معتبر نیست.", {
        [field]: "ویژگی معتبر از نوع درست انتخاب کنید.",
      });
}
export async function saveProduct(data: ProductInput, id?: string) {
  await connectDatabase();
  await validateRefs(data);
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
    if (!id) return await Product.create(fields);
    if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
      throw new ContentError(409, "نسخه محصول معتبر نیست؛ صفحه را تازه کنید.");
    const unset = {
      ...(!category ? { category: 1 } : {}),
      ...(!featuredImage ? { featuredImage: 1 } : {}),
    };
    const result = await Product.findOneAndUpdate(
      { _id: id, updatedAt: new Date(updatedAt) },
      { $set: fields, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { returnDocument: "after", runValidators: true },
    );
    if (!result)
      throw new ContentError(
        409,
        "محصول حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
      );
    return result;
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "نشانی محصول تکراری است.", {
        slug: "این نشانی قبلاً استفاده شده است.",
      });
    throw error;
  }
}
export async function removeProduct(id: string, updatedAt: string) {
  await connectDatabase();
  if (!updatedAt || Number.isNaN(Date.parse(updatedAt)))
    throw new ContentError(409, "نسخه محصول معتبر نیست.");
  if (await Message.exists({ product: id }))
    throw new ContentError(
      409,
      "این محصول در پیام‌ها استفاده شده و قابل حذف نیست.",
    );
  const result = await Product.deleteOne({
    _id: id,
    updatedAt: new Date(updatedAt),
  });
  if (!result.deletedCount)
    throw new ContentError(
      409,
      "محصول حذف یا تغییر کرده است؛ فهرست را تازه کنید.",
    );
}
export async function listProducts(
  page: number,
  published = false,
  filters?: AdminListFilters,
) {
  await connectDatabase();
  const filter: Record<string, unknown> = published
    ? { status: "published" }
    : adminListFilter(filters);
  if (published) {
    const ids = await Category.find({ status: "published" }).distinct("_id");
    filter.$or = [{ category: null }, { category: { $in: ids } }];
  }
  const limit = 12;
  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ order: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);
  const categories = published
    ? []
    : await Category.find({
        _id: { $in: items.map((item) => item.category).filter(Boolean) },
      })
        .select("title")
        .lean();
  return {
    items: items.map(dto),
    categoryNames: Object.fromEntries(
      categories.map((category) => [String(category._id), category.title]),
    ),
    total,
    page,
    limit,
  };
}
export async function publicProduct(slug: string) {
  if (slug.length > 160 || !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(slug))
    return null;
  await connectDatabase();
  const item = await Product.findOne({ slug, status: "published" }).lean();
  if (
    !item ||
    (item.category &&
      !(await Category.exists({ _id: item.category, status: "published" })))
  )
    return null;
  const [category, industries, attrs, media] = await Promise.all([
    item.category
      ? Category.findOne({ _id: item.category, status: "published" })
          .select("title slug")
          .lean()
      : null,
    Industry.find({ _id: { $in: item.industries || [] }, status: "published" })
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
    Media.find({ _id: { $in: item.images || [] }, isPublic: true })
      .select("alt")
      .lean(),
  ]);
  return {
    ...dto(item),
    categoryInfo: category
      ? { title: category.title, slug: category.slug }
      : null,
    industryNames: industries.map((entry) => entry.title as string),
    attributes: attrs.map((entry) => ({
      title: entry.title as string,
      kind: entry.kind as string,
    })),
    media: media.map((entry) => ({
      id: String(entry._id),
      alt: (entry.alt || "") as string,
    })),
  };
}
export async function productChoices() {
  await connectDatabase();
  const [categories, industries, taxonomy] = await Promise.all([
    Category.find({ status: "published" })
      .sort({ order: 1, _id: 1 })
      .select("title")
      .limit(500)
      .lean(),
    Industry.find({ status: "published" })
      .sort({ order: 1, _id: 1 })
      .select("title")
      .limit(500)
      .lean(),
    Taxonomy.find({ status: "published" })
      .sort({ order: 1, _id: 1 })
      .select("title kind")
      .limit(1000)
      .lean(),
  ]);
  const convert = (item: { _id: unknown; title: string; kind?: string }) => ({
    id: String(item._id),
    title: item.title,
    ...(item.kind ? { kind: item.kind } : {}),
  });
  return {
    categories: categories.map(convert),
    industries: industries.map(convert),
    taxonomy: taxonomy.map(convert),
  };
}
