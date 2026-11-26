export type AdminListFilters = {
  title: string;
  status: "" | "draft" | "published" | "inactive";
};

export function parseAdminListFilters(
  params: URLSearchParams,
): AdminListFilters | null {
  if (params.getAll("title").length > 1 || params.getAll("status").length > 1)
    return null;
  const title = (params.get("title") || "").trim();
  const status = params.get("status") || "";
  if (
    title.length > 120 ||
    !["", "draft", "published", "inactive"].includes(status)
  )
    return null;
  return { title, status: status as AdminListFilters["status"] };
}

export function adminListFilter(
  filters?: AdminListFilters,
): Record<string, unknown> {
  const query: Record<string, unknown> = {};
  if (filters?.title)
    query.title = {
      $regex: filters.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      $options: "i",
    };
  if (filters?.status) query.status = filters.status;
  return query;
}
