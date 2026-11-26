import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { POST as submit } from "@/app/api/forms/route";
import { GET as list } from "@/app/api/admin/messages/route";
import {
  GET as detail,
  PATCH as update,
} from "@/app/api/admin/messages/[id]/route";
import { Category, Message, Product, Service } from "@/lib/db/models";
import { LoginAttempt } from "@/lib/auth/models";
import { removeProduct } from "./products";
import { removeService } from "./services";
const uri = process.env.TEST_MONGODB_URI,
  origin = "http://localhost:3000";
let cookie = "",
  product = "",
  service = "",
  hiddenProduct = "";
function req(
  path: string,
  method = "GET",
  body?: unknown,
  auth = false,
  requestOrigin = origin,
) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      origin: requestOrigin,
      ...(auth ? { cookie } : {}),
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const input = {
  type: "contact",
  name: "کاربر آزمایشی",
  contact: "test@example.com",
  body: "این یک پیام آزمایشی برای بررسی است.",
  productType: "",
  industryName: "",
  product: "",
  service: "",
  sourcePath: "",
  website: "",
};
describe.skipIf(!uri)("inbound messages", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("inbound.admin", "testing-inbound-password");
    const res = await login(
      req("/api/admin/login", "POST", {
        username: "inbound.admin",
        password: "testing-inbound-password",
      }),
    );
    cookie = `${sessionCookieName}=${res.cookies.get(sessionCookieName)?.value}`;
    const hidden = await Category.create({
      title: "مخفی",
      slug: "hidden",
      status: "inactive",
    });
    const p = await Product.create({
      title: "محصول",
      slug: "box",
      status: "published",
    });
    product = String(p._id);
    const h = await Product.create({
      title: "مخفی",
      slug: "hidden-product",
      status: "published",
      category: hidden._id,
    });
    hiddenProduct = String(h._id);
    const s = await Service.create({
      title: "خدمت",
      slug: "design",
      status: "published",
    });
    service = String(s._id);
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("validates origin, fields, honeypot and associated published records", async () => {
    expect(
      (
        await submit(
          req("/api/forms", "POST", input, false, "https://evil.example"),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await submit(
          req("/api/forms", "POST", { ...input, contact: "not-contact" }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await submit(req("/api/forms", "POST", { ...input, website: "bot" })))
        .status,
    ).toBe(400);
    expect(
      (
        await submit(
          req("/api/forms", "POST", { ...input, type: "consultation" }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "inquiry",
            product: hiddenProduct,
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "inquiry",
            product: new mongoose.Types.ObjectId().toString(),
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "inquiry",
            product,
            service,
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "inquiry",
            product,
            sourcePath: "/products/tampered",
          }),
        )
      ).status,
    ).toBe(400);
    expect(await Message.countDocuments()).toBe(0);
  });
  it("stores all three types and permits only authenticated status updates", async () => {
    expect((await submit(req("/api/forms", "POST", input))).status).toBe(201);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "consultation",
            contact: "consult@example.com",
            productType: "هاردباکس",
            industryName: "عطر",
            product,
            sourcePath: "/products/box",
          }),
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await submit(
          req("/api/forms", "POST", {
            ...input,
            type: "inquiry",
            contact: "inquiry@example.com",
            service,
            sourcePath: "/services/design",
          }),
        )
      ).status,
    ).toBe(201);
    expect((await list(req("/api/admin/messages"))).status).toBe(401);
    const rows = await (
      await list(req("/api/admin/messages", "GET", undefined, true))
    ).json();
    expect(rows.total).toBe(3);
    const record = await Message.findOne({ type: "consultation" }).lean();
    expect(record?.productType).toBe("هاردباکس");
    expect(record?.industryName).toBe("عطر");
    expect(record?.sourcePath).toBe("/products/box");
    const id = String(record?._id);
    expect(
      (await detail(req(`/api/admin/messages/${id}`), context(id))).status,
    ).toBe(401);
    const d = await (
      await detail(
        req(`/api/admin/messages/${id}`, "GET", undefined, true),
        context(id),
      )
    ).json();
    expect(d.productTitle).toBe("محصول");
    expect(
      (
        await update(
          req(
            `/api/admin/messages/${id}`,
            "PATCH",
            { status: "answered", updatedAt: d.updatedAt },
            true,
            "https://evil.example",
          ),
          context(id),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await update(
          req(
            `/api/admin/messages/${id}`,
            "PATCH",
            { status: "bad", updatedAt: d.updatedAt },
            true,
          ),
          context(id),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await update(
          req(
            `/api/admin/messages/${id}`,
            "PATCH",
            { status: "in_progress", updatedAt: d.updatedAt },
            true,
          ),
          context(id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await update(
          req(
            `/api/admin/messages/${id}`,
            "PATCH",
            { status: "answered", updatedAt: d.updatedAt },
            true,
          ),
          context(id),
        )
      ).status,
    ).toBe(409);
    const latest = await (
      await detail(
        req(`/api/admin/messages/${id}`, "GET", undefined, true),
        context(id),
      )
    ).json();
    expect(
      (
        await update(
          req(
            `/api/admin/messages/${id}`,
            "PATCH",
            { status: "answered", updatedAt: latest.updatedAt },
            true,
          ),
          context(id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await (
          await list(
            req("/api/admin/messages?status=answered", "GET", undefined, true),
          )
        ).json()
      ).total,
    ).toBe(1);
    const p = await Product.findById(product).lean();
    const s = await Service.findById(service).lean();
    await expect(
      removeProduct(product, p!.updatedAt.toISOString()),
    ).rejects.toThrow();
    await expect(
      removeService(service, s!.updatedAt.toISOString()),
    ).rejects.toThrow();
  });
  it("enforces shared per-contact rate limits without trusting request IP headers", async () => {
    for (let i = 0; i < 5; i++)
      expect(
        (
          await submit(
            req("/api/forms", "POST", {
              ...input,
              contact: "rate@example.com",
            }),
          )
        ).status,
      ).toBe(201);
    expect(
      (
        await submit(
          req("/api/forms", "POST", { ...input, contact: "rate@example.com" }),
        )
      ).status,
    ).toBe(429);
    expect(
      await LoginAttempt.countDocuments({ _id: /^inbound:contact:/ }),
    ).toBeGreaterThan(0);
  });
});
