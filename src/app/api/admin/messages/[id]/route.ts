import { publicSms } from "@/lib/sms/service";
import { MessageAttachment } from "@/lib/attachments/model";
import { NextRequest } from "next/server";
import { json } from "@/lib/auth/http";
import { requireAdmin } from "@/lib/media/http";
import { validId } from "@/lib/media/service";
import { contentError, readContentJson } from "@/lib/content/http";
import { connectDatabase } from "@/lib/db/connect";
import { Message, Product, Service } from "@/lib/db/models";
export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    await connectDatabase();
    const item = await Message.findById(id).lean();
    if (!item) return json({ error: "پیام پیدا نشد." }, 404);
    const [product, service, attachments] = await Promise.all([
      item.product
        ? Product.findById(item.product).select("title").lean()
        : null,
      item.service
        ? Service.findById(item.service).select("title").lean()
        : null,
      MessageAttachment.find({
        _id: { $in: item.attachments || [] },
        messageId: item._id,
      })
        .select("name contentType size")
        .lean(),
    ]);
    return json({
      id: String(item._id),
      type: item.type,
      name: item.name,
      contact: item.contact,
      body: item.body,
      industryName: item.industryName || "",
      productType: item.productType || "",
      productTitle: product?.title || "",
      serviceTitle: service?.title || "",
      sourcePath: item.sourcePath || "",
      sms: publicSms(item.sms),
      attachments: attachments.map((attachment) => ({
        id: String(attachment._id),
        name: attachment.name,
        contentType: attachment.contentType,
        size: attachment.size,
      })),
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    });
  } catch (error) {
    return contentError(error);
  }
}
export async function PATCH(request: NextRequest, { params }: Context) {
  const denied = await requireAdmin(request, true);
  if (denied) return denied;
  const { id } = await params;
  if (!validId(id)) return json({ error: "شناسه معتبر نیست." }, 400);
  try {
    const body = (await readContentJson(request)) as {
      status?: unknown;
      updatedAt?: unknown;
    } | null;
    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      Object.keys(body).sort().join(",") !== "status,updatedAt" ||
      typeof body.status !== "string" ||
      !["new", "in_progress", "answered"].includes(body.status) ||
      typeof body.updatedAt !== "string" ||
      Number.isNaN(Date.parse(body.updatedAt))
    )
      return json({ error: "اطلاعات معتبر نیست." }, 400);
    await connectDatabase();
    const item = await Message.findOneAndUpdate(
      { _id: id, updatedAt: new Date(body.updatedAt) },
      { $set: { status: body.status } },
      { returnDocument: "after", runValidators: true },
    )
      .select("status updatedAt")
      .lean();
    if (!item)
      return json(
        { error: "پیام تغییر کرده یا پیدا نشد؛ فهرست را تازه کنید." },
        409,
      );
    return json({ status: item.status, updatedAt: item.updatedAt });
  } catch (error) {
    return contentError(error);
  }
}
