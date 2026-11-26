import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { AdminPanel } from "@/components/admin-panel";
import { PortfolioManager } from "@/components/portfolio-manager";
export const runtime = "nodejs";
export default async function Page() {
  const admin = await authenticate(
    (await cookies()).get(sessionCookieName)?.value,
  );
  if (!admin) redirect("/admin/login");
  return (
    <AdminPanel username={admin.username} title="نمونه‌کارها">
      <PortfolioManager />
    </AdminPanel>
  );
}
