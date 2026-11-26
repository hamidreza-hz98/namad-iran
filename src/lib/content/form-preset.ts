import { notFound } from "next/navigation";
import { cachedProduct } from "./product-cache";
import { cachedService } from "./service-cache";
export async function resolveFormPreset(query: {
  product?: string | string[];
  service?: string | string[];
}) {
  if (query.product === undefined && query.service === undefined)
    return undefined;
  if (
    (query.product !== undefined && query.service !== undefined) ||
    (query.product !== undefined && typeof query.product !== "string") ||
    (query.service !== undefined && typeof query.service !== "string")
  )
    notFound();
  const type: "product" | "service" =
    query.product !== undefined ? "product" : "service";
  const slug = (type === "product" ? query.product : query.service) as string;
  const item =
    type === "product" ? await cachedProduct(slug) : await cachedService(slug);
  if (!item) notFound();
  return { type, id: item.id, title: item.title, slug: item.slug };
}
