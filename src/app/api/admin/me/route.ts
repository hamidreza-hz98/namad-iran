import { NextRequest } from "next/server";
import { sessionCookieName } from "@/lib/auth/security";
import { authenticate } from "@/lib/auth/service";
import { json } from "@/lib/auth/http";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  try {
    const admin = await authenticate(
      request.cookies.get(sessionCookieName)?.value,
    );
    return admin
      ? json({ username: admin.username })
      : json({ error: "ابتدا وارد شوید." }, 401);
  } catch {
    return json({ error: "سرویس موقتاً در دسترس نیست." }, 503);
  }
}
