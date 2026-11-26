import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { AdminPanel } from "@/components/admin-panel";
import { MediaLibrary } from "@/components/media-library";
export const runtime = "nodejs";
export default async function MediaPage() {
  const admin = await authenticate(
    (await cookies()).get(sessionCookieName)?.value,
  );
  if (!admin) redirect("/admin/login");
  return (
    <AdminPanel username={admin.username} title="رسانه‌ها">
      <MediaLibrary />
    </AdminPanel>
  );
}
