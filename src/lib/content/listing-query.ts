export const filterFields = {
  industry: { field: "industries", label: "صنعت", kind: "industry" },
  packaging: {
    field: "packagingTypes",
    label: "نوع بسته‌بندی",
    kind: "packagingType",
  },
  application: { field: "applications", label: "کاربرد", kind: "application" },
  material: { field: "materials", label: "جنس", kind: "material" },
  technique: {
    field: "printTechniques",
    label: "تکنیک چاپ",
    kind: "printTechnique",
  },
} as const;
export type FilterField = keyof typeof filterFields;
export type ListingType = "products" | "portfolio";
export type ListingQuery = {
  page: number;
  sort: "order" | "newest" | "featured";
  filters: Partial<Record<FilterField, string>>;
  invalid: boolean;
};
export const allowedFields: Record<ListingType, FilterField[]> = {
  products: ["industry", "packaging", "application", "material", "technique"],
  portfolio: ["industry", "packaging", "material", "technique"],
};
export function parseListing(
  type: ListingType,
  raw: Record<string, string | string[] | undefined>,
): ListingQuery {
  const result: ListingQuery = {
    page: 1,
    sort: "order",
    filters: {},
    invalid: false,
  };
  const allow = allowedFields[type];
  for (const key of Object.keys(raw))
    if (![...allow, "sort", "page"].includes(key as FilterField))
      result.invalid = true;
  if (raw.page !== undefined) {
    if (
      typeof raw.page === "string" &&
      /^[1-9]\d{0,2}$/.test(raw.page) &&
      Number(raw.page) <= 100
    )
      result.page = Number(raw.page);
    else result.invalid = true;
  }
  if (raw.sort !== undefined) {
    if (
      typeof raw.sort === "string" &&
      ["order", "newest", "featured"].includes(raw.sort)
    )
      result.sort = raw.sort as ListingQuery["sort"];
    else result.invalid = true;
  }
  for (const field of allow) {
    const value = raw[field];
    if (value === undefined || value === "") continue;
    if (
      typeof value !== "string" ||
      value.length > 160 ||
      !/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(value)
    )
      result.invalid = true;
    else result.filters[field] = value;
  }
  return result;
}
export function listingHref(
  type: ListingType,
  query: ListingQuery,
  page: number,
) {
  const params = new URLSearchParams();
  for (const field of allowedFields[type])
    if (query.filters[field]) params.set(field, query.filters[field]!);
  if (query.sort !== "order") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  const suffix = params.toString();
  return `/${type}${suffix ? `?${suffix}` : ""}`;
}
