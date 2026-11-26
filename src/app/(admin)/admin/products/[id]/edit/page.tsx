import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { AdminPanel } from "@/components/admin-panel";
import { ProductEditor } from "@/components/product-editor";
export const runtime = "nodejs";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await authenticate(
    (await cookies()).get(sessionCookieName)?.value,
  );
  if (!admin) redirect("/admin/login");
  const { id } = await params;
  return (
    <AdminPanel username={admin.username} title="ویرایش محصول">
      <ProductEditor productId={id} />
    </AdminPanel>
  );
}
