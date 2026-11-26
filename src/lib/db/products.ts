import { connectDatabase } from "./connect";
import { Product } from "./models";

/** Small server-side repository boundary; authorization belongs to callers. */
export async function getPublishedProductBySlug(slug: string) {
  await connectDatabase();
  return Product.findOne({ slug, status: "published" }).lean().exec();
}
