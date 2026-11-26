import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Taxonomy,
} from "@/lib/db/models";
import {
  allowedFields,
  filterFields,
  type ListingQuery,
  type ListingType,
  type FilterField,
} from "./listing-query";
export type ListingChoice = { slug: string; title: string };
export type FilterChoices = Partial<Record<FilterField, ListingChoice[]>>;
export async function listFiltered(type: ListingType, query: ListingQuery) {
  await connectDatabase();
  const model = type === "products" ? Product : Project;
  const categories = await Category.find({ status: "published" }).distinct(
    "_id",
  );
  const eligible = {
    status: "published",
    $or: [{ category: null }, { category: { $in: categories } }],
  };
  const fields = allowedFields[type];
  const options = await Promise.all(
    fields.map(async (field) => {
      const spec = filterFields[field];
      const ids = await model.distinct(spec.field, eligible);
      const records =
        spec.kind === "industry"
          ? await Industry.find({ _id: { $in: ids }, status: "published" })
              .sort({ order: 1, _id: 1 })
              .select("title slug")
              .lean()
          : await Taxonomy.find({
              _id: { $in: ids },
              status: "published",
              kind: spec.kind,
            })
              .sort({ order: 1, _id: 1 })
              .select("title slug")
              .lean();
      return { field, records };
    }),
  );
  const choices: FilterChoices = {};
  const filter: Record<string, unknown> = { ...eligible };
  let invalid = query.invalid;
  for (const { field, records } of options) {
    choices[field] = records.map((record) => ({
      title: record.title as string,
      slug: record.slug as string,
    }));
    const slug = query.filters[field];
    if (slug) {
      const found = records.find((record) => record.slug === slug);
      if (!found) invalid = true;
      else
        filter[filterFields[field].field] = new mongoose.Types.ObjectId(
          String(found._id),
        );
    }
  }
  const limit = 12;
  if (invalid)
    return {
      items: [],
      total: 0,
      limit,
      page: query.page,
      choices,
      invalid: true,
    };
  const sort: Record<string, 1 | -1> =
    query.sort === "newest"
      ? ({ createdAt: -1, _id: -1 } as const)
      : query.sort === "featured"
        ? ({ featured: -1, order: 1, _id: 1 } as const)
        : ({ order: 1, _id: 1 } as const);
  const [items, total] = await Promise.all([
    model
      .find(filter)
      .select("title slug shortDescription featuredImage badges")
      .sort(sort)
      .skip((query.page - 1) * limit)
      .limit(limit)
      .lean(),
    model.countDocuments(filter),
  ]);
  return {
    items: items.map((item) => ({
      id: String(item._id),
      title: item.title as string,
      slug: item.slug as string,
      shortDescription: (item.shortDescription || "") as string,
      featuredImage: item.featuredImage ? String(item.featuredImage) : "",
      badges: (item.badges || []) as string[],
    })),
    total,
    page: query.page,
    limit,
    choices,
    invalid: false,
  };
}
