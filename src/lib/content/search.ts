import { plainText } from "./rich-text";
import { connectDatabase } from "@/lib/db/connect";
import { Category, Product, Project, Service } from "@/lib/db/models";
import { searchTerms } from "./search-normalize";
export type SearchItem = {
  id: string;
  title: string;
  description: string;
  image: string;
  slug: string;
  type: "category" | "product" | "project" | "service";
};
const models = [
  { type: "category", model: Category },
  { type: "product", model: Product },
  { type: "project", model: Project },
  { type: "service", model: Service },
] as const;
export async function searchContent(query: string, page: number, size = 12) {
  const terms = searchTerms(query);
  if (
    !terms.length ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 10 ||
    !Number.isInteger(size) ||
    size < 1 ||
    size > 12
  )
    return { items: [] as SearchItem[], total: 0, page, limit: size };
  await connectDatabase();
  const categories = await Category.find({ status: "published" }).distinct(
    "_id",
  );
  const results = await Promise.all(
    models.map(async ({ type, model }) => {
      const filter = {
        status: "published",
        searchTokens: { $all: terms },
        ...(type !== "category"
          ? { $or: [{ category: null }, { category: { $in: categories } }] }
          : {}),
      };
      const [rows, total] = await Promise.all([
        model
          .find(filter)
          .select(
            "title slug shortDescription description order image featuredImage images",
          )
          .sort({ order: 1, _id: 1 })
          .limit(page * size)
          .maxTimeMS(3000)
          .lean(),
        model.countDocuments(filter).maxTimeMS(3000),
      ]);
      return {
        items: rows.map((row) => ({
          id: String(row._id),
          title: row.title as string,
          description: plainText(
            (row.shortDescription || row.description || "") as string,
          ).slice(0, 180),
          image: String(
            ("image" in row && row.image) ||
              ("featuredImage" in row && row.featuredImage) ||
              ("images" in row && row.images?.[0]) ||
              "",
          ),
          slug: row.slug as string,
          type,
        })),
        total,
      };
    }),
  );
  const items = results
    .flatMap((result) => result.items)
    .slice((page - 1) * size, page * size);
  return {
    items,
    total: results.reduce((count, result) => count + result.total, 0),
    page,
    limit: size,
  };
}
