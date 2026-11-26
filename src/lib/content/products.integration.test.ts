import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/products/route";
import { PUT, DELETE } from "@/app/api/admin/products/[id]/route";
import {
  Category,
  Industry,
  Message,
  Product,
  Taxonomy,
} from "@/lib/db/models";
import { createMedia, deleteMedia } from "@/lib/media/service";
import { Media } from "@/lib/media/model";
import { listProducts, publicProduct } from "./products";

const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
let cookie = "";
function req(
  path: string,
  method = "GET",
  data?: unknown,
  withCookie = true,
  requestOrigin = origin,
) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      origin: requestOrigin,
      ...(withCookie ? { cookie } : {}),
      ...(data ? { "content-type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const input = {
  title: "جعبه",
  slug: "box",
  shortDescription: "توضیح کوتاه",
  description: "توضیح کامل",
  category: "",
  industries: [],
  packagingTypes: [],
  applications: [],
  materials: [],
  printTechniques: [],
  images: [],
  featuredImage: "",
  badges: ["منتخب"],
  status: "draft",
  order: 4,
  featured: false,
  seo: { title: "", description: "", shareImage: "" },
};
describe.skipIf(!uri)("product workflows with isolated MongoDB", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("product.admin", "testing-product-password");
    await Promise.all([
      Product.createIndexes(),
      Category.createIndexes(),
      Industry.createIndexes(),
      Taxonomy.createIndexes(),
    ]);
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "product.admin", password: "testing-product-password" },
        false,
      ),
    );
    cookie = `${sessionCookieName}=${res.cookies.get(sessionCookieName)?.value}`;
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("requires authentication, same origin, valid fields and unique slugs", async () => {
    expect(
      (
        await POST(
          req("/api/admin/products", "POST", {
            ...input,
            catalogColor: "url(javascript:alert(1))",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(
          req("/api/admin/products", "POST", {
            ...input,
            catalogMaterial: "invalid",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await GET(req("/api/admin/products", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/products",
            "POST",
            input,
            true,
            "https://evil.example",
          ),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await POST(
          req("/api/admin/products", "POST", {
            ...input,
            slug: "bad slug",
            order: -1,
          }),
        )
      ).status,
    ).toBe(400);
    expect((await POST(req("/api/admin/products", "POST", input))).status).toBe(
      201,
    );
    expect((await POST(req("/api/admin/products", "POST", input))).status).toBe(
      409,
    );
    expect(await publicProduct("box")).toBeNull();
  });
  it("validates linked records and image visibility and supports the full lifecycle", async () => {
    const category = await Category.create({
      title: "دسته",
      slug: "category",
      status: "published",
    });
    const industry = await Industry.create({
      title: "غذایی",
      slug: "food",
      status: "published",
    });
    const material = await Taxonomy.create({
      title: "مقوا",
      slug: "paper",
      status: "published",
      kind: "material",
    });
    const bytes = await sharp({
      create: { width: 80, height: 40, channels: 3, background: "#886644" },
    })
      .png()
      .toBuffer();
    const media = await createMedia(
      bytes,
      "sample.png",
      "تصویر نمونه",
      "image/png",
    );
    let item = (await (await GET(req("/api/admin/products"))).json()).items[0];
    const linked = {
      ...input,
      title: "جعبه ویژه",
      slug: "special",
      status: "published",
      category: String(category._id),
      industries: [String(industry._id)],
      materials: [String(material._id)],
      images: [media.id],
      featuredImage: media.id,
      seo: {
        title: "عنوان سفارشی",
        description: "توضیح سئو",
        shareImage: media.id,
      },
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", linked),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    await Media.updateOne({ _id: media.id }, { isPublic: true });
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", {
            ...linked,
            materials: [String(industry._id)],
          }),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", {
            ...linked,
            featuredImage: new mongoose.Types.ObjectId().toString(),
          }),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", linked),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", linked),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    const published = await publicProduct("special");
    expect(published?.effectiveSeo.title).toBe("عنوان سفارشی");
    expect(published?.media[0].alt).toBe("تصویر نمونه");
    expect(published?.attributes[0].title).toBe("مقوا");
    expect(await publicProduct("box")).toBeNull();
    expect((await listProducts(1, true)).total).toBe(1);
    await expect(deleteMedia(media.id)).rejects.toThrow();
    await Category.updateOne({ _id: category._id }, { status: "inactive" });
    expect(await publicProduct("special")).toBeNull();
    expect((await listProducts(1, true)).total).toBe(0);
    await Category.updateOne({ _id: category._id }, { status: "published" });
    item = (await (await GET(req("/api/admin/products"))).json()).items[0];
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", {
            ...linked,
            status: "inactive",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(await publicProduct("special")).toBeNull();
    item = (await (await GET(req("/api/admin/products"))).json()).items[0];
    expect(
      (
        await PUT(
          req(`/api/admin/products/${item.id}`, "PUT", {
            ...linked,
            title: "عنوان جدید",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect((await publicProduct("special"))?.effectiveSeo.title).toBe(
      "عنوان سفارشی",
    );
    item = (await (await GET(req("/api/admin/products"))).json()).items[0];
    await Message.create({
      type: "inquiry",
      name: "نام",
      contact: "تماس",
      body: "متن",
      product: item.id,
    });
    expect(
      (
        await DELETE(
          req(`/api/admin/products/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    await Message.deleteMany({});
    expect(
      (
        await DELETE(
          req(
            `/api/admin/products/${item.id}`,
            "DELETE",
            { updatedAt: item.updatedAt },
            false,
          ),
          context(item.id),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await DELETE(
          req(`/api/admin/products/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
  });
});
