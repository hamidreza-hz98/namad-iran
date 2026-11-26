import { NextRequest } from "next/server";
import { isSameOrigin, sessionCookieName } from "@/lib/auth/security";
import { authenticate, revokeSession } from "@/lib/auth/service";
import { json } from "@/lib/auth/http";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request))
      return json({ error: "درخواست نامعتبر است." }, 403);
    const token = request.cookies.get(sessionCookieName)?.value;
    if (!(await authenticate(token)))
      return json({ error: "ابتدا وارد شوید." }, 401);
    await revokeSession(token);
    const response = json({ ok: true });
    response.cookies.set(sessionCookieName, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch {
    return json({ error: "خروج موقتاً در دسترس نیست." }, 503);
  }
}
