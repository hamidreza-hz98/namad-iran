import { initialSms } from "@/lib/sms/service";
import mongoose from "mongoose";
import { MessageAttachment } from "@/lib/attachments/model";
import { prepareAttachments } from "@/lib/attachments/service";
import { z } from "zod";
import { connectDatabase } from "@/lib/db/connect";
import { Category, Industry, Message, Product, Service } from "@/lib/db/models";
import { LoginAttempt } from "@/lib/auth/models";
import { digest } from "@/lib/auth/security";
import { ContentError } from "./taxonomy";
import { safeEmail, safePhone } from "./safe-links";
const id = z.union([z.string().regex(/^[a-f0-9]{24}$/i), z.literal("")]);
const form = z
  .object({
    type: z.enum(["contact", "consultation", "inquiry"]),
    name: z
      .string()
      .trim()
      .min(2, "نام باید دست‌کم ۲ نویسه باشد.")
      .max(200, "نام بیش از حد طولانی است."),
    contact: z
      .string()
      .trim()
      .min(1, "راه ارتباطی را وارد کنید.")
      .max(254, "راه ارتباطی بیش از حد طولانی است.")
      .refine(
        (v) => !!safeEmail(v) || !!safePhone(v),
        "ایمیل یا شماره تلفن معتبر وارد کنید.",
      ),
    body: z
      .string()
      .trim()
      .min(10, "شرح درخواست باید حداقل ۱۰ نویسه باشد.")
      .max(10000, "شرح درخواست بیش از حد طولانی است."),
    productType: z.string().trim().max(200),
    industryName: z.string().trim().max(200),
    product: id,
    service: id,
    sourcePath: z.string().max(2048),
    website: z.string().max(200),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.type === "consultation") {
      if (!value.productType)
        ctx.addIssue({
          code: "custom",
          path: ["productType"],
          message: "نوع محصول را وارد کنید.",
        });
      if (!value.industryName)
        ctx.addIssue({
          code: "custom",
          path: ["industryName"],
          message: "صنعت را وارد کنید.",
        });
    } else if (value.productType || value.industryName)
      ctx.addIssue({ code: "custom", message: "فیلدهای اضافی مجاز نیستند." });
    if (value.product && value.service)
      ctx.addIssue({
        code: "custom",
        message: "تنها یک محصول یا خدمت انتخاب کنید.",
      });
    if (
      value.type === "contact" &&
      (value.product || value.service || value.sourcePath)
    )
      ctx.addIssue({ code: "custom", message: "اطلاعات تماس معتبر نیست." });
  });
export type InboundForm = z.infer<typeof form>;
export function parseInbound(value: unknown) {
  const parsed = form.safeParse(value);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(400, "لطفاً اطلاعات فرم را بررسی کنید.", fields);
  }
  return parsed.data;
}
const WINDOW_MS = 15 * 60 * 1000;
export async function consumeInboundLimit(key: string, limit: number) {
  await connectDatabase();
  const bucket = Math.floor(Date.now() / WINDOW_MS);
  const expiresAt = new Date((bucket + 2) * WINDOW_MS);
  const row = await LoginAttempt.findOneAndUpdate(
    { _id: `inbound:${key}:${bucket}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  ).lean();
  return !!row && row.count <= limit;
}
async function visibleItem(type: "product" | "service", id: string) {
  const model = type === "product" ? Product : Service;
  const record = await model
    .findOne({ _id: id, status: "published" })
    .select("slug title category")
    .lean();
  if (
    !record ||
    (record.category &&
      !(await Category.exists({ _id: record.category, status: "published" })))
  )
    return null;
  return record;
}
export async function saveInbound(input: InboundForm, files: File[] = []) {
  await connectDatabase();
  if (input.website) throw new ContentError(400, "درخواست معتبر نیست.");
  const selectedType = input.product
    ? "product"
    : input.service
      ? "service"
      : null;
  const selected = selectedType
    ? await visibleItem(selectedType, input.product || input.service)
    : null;
  if (selectedType && !selected)
    throw new ContentError(400, "محصول یا خدمت انتخاب‌شده در دسترس نیست.");
  let sourcePath = `/${input.type === "contact" ? "contact" : input.type}`;
  if (input.sourcePath) {
    if (!selected || !selectedType)
      throw new ContentError(400, "منبع درخواست معتبر نیست.");
    const canonical = `/${selectedType === "product" ? "products" : "services"}/${selected.slug}`;
    if (input.sourcePath !== canonical)
      throw new ContentError(400, "منبع با مورد انتخاب‌شده مطابقت ندارد.");
    sourcePath = canonical;
  }
  const identity = (
    safeEmail(input.contact) || safePhone(input.contact)
  ).toLowerCase();
  if (!(await consumeInboundLimit(`contact:${digest(identity)}`, 5)))
    throw new ContentError(
      429,
      "تعداد درخواست‌ها بیش از حد مجاز است؛ بعداً تلاش کنید.",
    );
  if (input.type === "contact" && files.length)
    throw new ContentError(400, "پیوست برای این فرم مجاز نیست.");
  const prepared = await prepareAttachments(files);
  const messageId = new mongoose.Types.ObjectId();
  const attachments = prepared.map((file) => ({
    ...file,
    _id: new mongoose.Types.ObjectId(),
    messageId,
  }));
  try {
    if (attachments.length) await MessageAttachment.insertMany(attachments);
    return await Message.create({
      _id: messageId,
      attachments: attachments.map((file) => file._id),
      type: input.type,
      name: input.name,
      contact: input.contact,
      body: input.body,
      productType: input.productType,
      industryName: input.industryName,
      ...(input.product ? { product: input.product } : {}),
      ...(input.service ? { service: input.service } : {}),
      sourcePath,
      status: "new",
      sms: initialSms(),
    });
  } catch (error) {
    if (attachments.length) {
      const mayExist = await Message.exists({ _id: messageId }).catch(
        () => true,
      );
      if (!mayExist)
        await MessageAttachment.deleteMany({ messageId }).catch(
          () => undefined,
        );
    }
    throw error;
  }
}
export async function formChoices() {
  await connectDatabase();
  const categories = await Category.find({ status: "published" }).distinct(
    "_id",
  );
  const filter = {
    status: "published",
    $or: [{ category: null }, { category: { $in: categories } }],
  };
  const [products, services, industries] = await Promise.all([
    Product.find(filter)
      .sort({ order: 1, _id: 1 })
      .select("title slug")
      .limit(500)
      .lean(),
    Service.find(filter)
      .sort({ order: 1, _id: 1 })
      .select("title slug")
      .limit(500)
      .lean(),
    Industry.find({ status: "published" })
      .sort({ order: 1, _id: 1 })
      .select("title")
      .limit(500)
      .lean(),
  ]);
  const convert = (entry: { _id: unknown; title: string; slug?: string }) => ({
    id: String(entry._id),
    title: entry.title,
    slug: entry.slug || "",
  });
  return {
    products: products.map(convert),
    services: services.map(convert),
    industries: industries.map(convert),
  };
}
