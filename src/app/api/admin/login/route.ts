import { NextRequest } from "next/server";
import {
  isSameOrigin,
  sessionCookieName,
  sessionSeconds,
} from "@/lib/auth/security";
import { login } from "@/lib/auth/service";
import { json, readLoginBody } from "@/lib/auth/http";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    if (!isSameOrigin(request))
      return json({ error: "درخواست نامعتبر است." }, 403);
    const data = await readLoginBody(request);
    if (!data) return json({ error: "اطلاعات واردشده معتبر نیست." }, 400);
    const result = await login(data.username, data.password);
    if (result.status === "limited")
      return json(
        { error: "تعداد تلاش‌ها بیش از حد مجاز است. بعداً دوباره تلاش کنید." },
        429,
      );
    if (result.status === "invalid")
      return json({ error: "نام کاربری یا رمز عبور نادرست است." }, 401);
    const response = json({ ok: true });
    response.cookies.set(sessionCookieName, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: sessionSeconds,
      expires: result.expiresAt,
    });
    return response;
  } catch {
    return json({ error: "ورود موقتاً در دسترس نیست." }, 503);
  }
}
