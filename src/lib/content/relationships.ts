import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Taxonomy,
} from "@/lib/db/models";

type Kind = "product" | "project" | "service";
export type RelatedCard = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  image: string;
  score: number;
};
export type RelatedResults = {
  products: RelatedCard[];
  projects: RelatedCard[];
  services: RelatedCard[];
};
const empty = (): RelatedResults => ({
  products: [],
  projects: [],
  services: [],
});
const weights = {
  category: 6,
  packagingTypes: 5,
  industries: 4,
  materials: 3,
  applications: 2,
  printTechniques: 2,
} as const;
const taxonomyFields = {
  packagingTypes: "packagingType",
  materials: "material",
  applications: "application",
  printTechniques: "printTechnique",
} as const;
const models = { product: Product, project: Project, service: Service };

// Score and sort inside MongoDB before limiting: no candidate can be excluded by an arbitrary pre-limit.
export async function findRelated(
  kind: Kind,
  id: string,
): Promise<RelatedResults> {
  if (!/^[a-f0-9]{24}$/i.test(id)) return empty();
  await connectDatabase();
  const source = await models[kind]
    .findOne({ _id: id, status: "published" })
    .lean();
  if (!source) return empty();
  const [categories, industries, taxonomy] = await Promise.all([
    Category.find({ status: "published" }).distinct("_id"),
    Industry.find({
      _id: { $in: source.industries || [] },
      status: "published",
    }).distinct("_id"),
    Taxonomy.find({
      _id: {
        $in: [
          ...(source.packagingTypes || []),
          ...(source.materials || []),
          ...(source.applications || []),
          ...(source.printTechniques || []),
        ],
      },
      status: "published",
    })
      .select("kind")
      .lean(),
  ]);
  const categoryIds = categories.map(String);
  if (source.category && !categoryIds.includes(String(source.category)))
    return empty();
  const activeTaxonomy = new Map(
    taxonomy.map((item) => [String(item._id), item.kind]),
  );
  const attrs = {
    industries,
    ...Object.fromEntries(
      Object.entries(taxonomyFields).map(([field, type]) => [
        field,
        (source[field] || []).filter(
          (value: unknown) => activeTaxonomy.get(String(value)) === type,
        ),
      ]),
    ),
  } as Record<
    keyof typeof taxonomyFields | "industries",
    mongoose.Types.ObjectId[]
  >;
  const clauses: Record<string, unknown>[] = [];
  const terms: object[] = [];
  if (source.category) {
    clauses.push({ category: source.category });
    terms.push({
      $cond: [{ $eq: ["$category", source.category] }, weights.category, 0],
    });
  }
  for (const field of [
    "packagingTypes",
    "industries",
    "materials",
    "applications",
    "printTechniques",
  ] as const) {
    if (!attrs[field].length) continue;
    clauses.push({ [field]: { $in: attrs[field] } });
    terms.push({
      $multiply: [
        weights[field],
        {
          $size: {
            $setIntersection: [{ $ifNull: [`$${field}`, []] }, attrs[field]],
          },
        },
      ],
    });
  }
  if (!clauses.length) return empty();
  const result = empty();
  const targets: { kind: Kind; key: keyof RelatedResults }[] =
    kind === "product"
      ? [
          { kind: "product", key: "products" },
          { kind: "project", key: "projects" },
        ]
      : kind === "service"
        ? [{ kind: "project", key: "projects" }]
        : [
            { kind: "product", key: "products" },
            { kind: "service", key: "services" },
          ];
  await Promise.all(
    targets.map(async ({ kind: targetKind, key }) => {
      const rows = await models[targetKind].aggregate([
        {
          $match: {
            status: "published",
            ...(kind === targetKind ? { _id: { $ne: source._id } } : {}),
            $and: [
              { $or: [{ category: null }, { category: { $in: categories } }] },
              { $or: clauses },
            ],
          },
        },
        { $set: { relationshipScore: { $add: terms } } },
        { $match: { relationshipScore: { $gt: 0 } } },
        { $sort: { relationshipScore: -1, order: 1, _id: 1 } },
        { $limit: 4 },
        {
          $project: {
            title: 1,
            slug: 1,
            shortDescription: 1,
            featuredImage: 1,
            relationshipScore: 1,
          },
        },
      ]);
      result[key] = rows.map((row) => ({
        id: String(row._id),
        title: row.title,
        slug: row.slug,
        shortDescription: row.shortDescription || "",
        image: row.featuredImage ? String(row.featuredImage) : "",
        score: row.relationshipScore,
      }));
    }),
  );
  return result;
}
