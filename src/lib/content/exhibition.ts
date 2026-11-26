import { connectDatabase } from "@/lib/db/connect";
import { Category, Industry, Product, Project, Service } from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { plainText } from "./rich-text";
import {
  makeExhibitionSlides,
  type ExhibitionRecord,
  type ExhibitionType,
} from "./exhibition-shared";

type Entry = {
  _id: unknown;
  title: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  image?: unknown;
  featuredImage?: unknown;
  images?: unknown[];
};
export async function getExhibition(type: ExhibitionType) {
  await connectDatabase();
  const model =
    type === "products"
      ? Product
      : type === "services"
        ? Service
        : type === "portfolio"
          ? Project
          : Industry;
  const categories =
    type === "industries"
      ? []
      : await Category.find({ status: "published" }).distinct("_id");
  const filter =
    type === "industries"
      ? { status: "published" }
      : {
          status: "published",
          $or: [{ category: null }, { category: { $in: categories } }],
        };
  const rows = (await model
    .find(filter)
    .select(
      "title slug shortDescription description image featuredImage images",
    )
    .sort({ order: 1, _id: 1 })
    .lean()) as Entry[];
  const items: ExhibitionRecord[] = rows.map((row) => {
    const gallery = (row.images || []).map(String);
    const featured = row.featuredImage ? String(row.featuredImage) : "";
    const imageIds =
      type === "industries"
        ? row.image
          ? [String(row.image)]
          : []
        : [featured, ...gallery].filter(Boolean);
    return {
      id: String(row._id),
      title: row.title,
      slug: row.slug,
      description: plainText(row.shortDescription || row.description || ""),
      imageIds,
    };
  });
  const ids = [...new Set(items.flatMap((item) => item.imageIds))];
  const images = ids.length
    ? await Media.find({ _id: { $in: ids }, isPublic: true })
        .select("alt")
        .lean()
    : [];
  return makeExhibitionSlides(
    items,
    new Map(
      images.map((image) => [String(image._id), String(image.alt || "")]),
    ),
  );
}
