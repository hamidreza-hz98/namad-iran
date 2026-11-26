import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { isCatalogType } from "@/lib/content/catalog";
import { AdminPanel } from "@/components/admin-panel";
import { CatalogManager } from "@/components/catalog-manager";
export const runtime = "nodejs";
export default async function Page({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const admin = await authenticate(
    (await cookies()).get(sessionCookieName)?.value,
  );
  if (!admin) redirect("/admin/login");
  const { type } = await params;
  if (!isCatalogType(type)) notFound();
  return (
    <AdminPanel
      username={admin.username}
      title={type === "categories" ? "دسته‌بندی‌ها" : "صنایع"}
    >
      <CatalogManager type={type} />
    </AdminPanel>
  );
}
