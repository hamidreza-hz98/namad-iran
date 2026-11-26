import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { contentError } from "@/lib/content/http";
import { connectDatabase } from "@/lib/db/connect";
import { Message } from "@/lib/db/models";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  try {
    const page = request.nextUrl.searchParams.get("page") || "1",
      status = request.nextUrl.searchParams.get("status") || "";
    if (
      !/^[1-9]\d{0,3}$/.test(page) ||
      !["", "new", "in_progress", "answered"].includes(status)
    )
      return json({ error: "فیلتر معتبر نیست." }, 400);
    await connectDatabase();
    const filter = status ? { status } : {};
    const [items, total] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((Number(page) - 1) * 20)
        .limit(20)
        .select("type name contact status createdAt")
        .lean(),
      Message.countDocuments(filter),
    ]);
    return json({
      items: items.map((item) => ({
        id: String(item._id),
        type: item.type,
        name: item.name,
        contact: item.contact,
        status: item.status,
        createdAt: item.createdAt,
      })),
      total,
      page: Number(page),
      limit: 20,
    });
  } catch (error) {
    return contentError(error);
  }
}
