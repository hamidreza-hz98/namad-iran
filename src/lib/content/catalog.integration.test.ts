import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/catalog/[type]/route";
import { PUT, DELETE } from "@/app/api/admin/catalog/[type]/[id]/route";
import { Category, Industry, Message, Product } from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { createMedia, deleteMedia } from "@/lib/media/service";
import sharp from "sharp";
import { getPublishedCategory, listCatalog } from "./catalog";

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
const ctx = (type: string, id?: string) => ({
  params: Promise.resolve(id ? { type, id } : { type }),
});
const input = {
  title: "جعبه",
  slug: "box",
  description: "توضیح دسته",
  status: "draft",
  order: 4,
  image: "",
  seo: { title: "", description: "", shareImage: "" },
};
describe.skipIf(!uri)("categories and industries", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("catalog.admin", "testing-catalog-password");
    await Promise.all([Category.createIndexes(), Industry.createIndexes()]);
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "catalog.admin", password: "testing-catalog-password" },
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
  it("enforces admin auth, CSRF, validation, uniqueness and media references", async () => {
    expect(
      (
        await GET(
          req("/api/admin/catalog/categories", "GET", undefined, false),
          ctx("categories"),
        )
      ).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/catalog/categories",
            "POST",
            input,
            true,
            "https://evil.example",
          ),
          ctx("categories"),
        )
      ).status,
    ).toBe(403);
    const invalid = await POST(
      req("/api/admin/catalog/categories", "POST", {
        ...input,
        slug: "bad slug",
        order: -2,
      }),
      ctx("categories"),
    );
    expect(invalid.status).toBe(400);
    expect((await invalid.json()).fields.slug).toBeDefined();
    const missingImage = await POST(
      req("/api/admin/catalog/categories", "POST", {
        ...input,
        image: new mongoose.Types.ObjectId().toString(),
      }),
      ctx("categories"),
    );
    expect(missingImage.status).toBe(400);
    expect(
      (
        await POST(
          req("/api/admin/catalog/categories", "POST", input),
          ctx("categories"),
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await POST(
          req("/api/admin/catalog/categories", "POST", input),
          ctx("categories"),
        )
      ).status,
    ).toBe(409);
    expect(await getPublishedCategory("box")).toBeNull();
  });
  it("reflects publication, rename, SEO, order, unpublication and stale edits", async () => {
    let item = (
      await (
        await GET(req("/api/admin/catalog/categories"), ctx("categories"))
      ).json()
    ).items[0];
    const update = {
      ...input,
      title: "جعبه ویژه",
      slug: "special-box",
      status: "published",
      order: 1,
      seo: { ...input.seo, title: "سئو ویژه" },
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/catalog/categories/${item.id}`, "PUT", update),
          ctx("categories", item.id) as {
            params: Promise<{ type: string; id: string }>;
          },
        )
      ).status,
    ).toBe(200);
    expect(await getPublishedCategory("box")).toBeNull();
    expect(
      (await getPublishedCategory("special-box"))?.effectiveSeo.title,
    ).toBe("سئو ویژه");
    expect((await listCatalog("categories", 1, true)).total).toBe(1);
    expect(
      (
        await PUT(
          req(`/api/admin/catalog/categories/${item.id}`, "PUT", update),
          ctx("categories", item.id) as {
            params: Promise<{ type: string; id: string }>;
          },
        )
      ).status,
    ).toBe(409);
    item = (
      await (
        await GET(req("/api/admin/catalog/categories"), ctx("categories"))
      ).json()
    ).items[0];
    await Product.create({
      title: "محصول",
      slug: "test-product",
      category: item.id,
    });
    expect(
      (
        await DELETE(
          req(`/api/admin/catalog/categories/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          ctx("categories", item.id) as {
            params: Promise<{ type: string; id: string }>;
          },
        )
      ).status,
    ).toBe(409);
    await Product.deleteMany({});
    expect(
      (
        await PUT(
          req(`/api/admin/catalog/categories/${item.id}`, "PUT", {
            ...update,
            status: "inactive",
            updatedAt: item.updatedAt,
          }),
          ctx("categories", item.id) as {
            params: Promise<{ type: string; id: string }>;
          },
        )
      ).status,
    ).toBe(200);
    expect(await getPublishedCategory("special-box")).toBeNull();
    expect((await listCatalog("categories", 1, true)).total).toBe(0);
  });
  it("protects industries referenced by messages and allows deletion after unlinking", async () => {
    expect(
      (
        await POST(
          req("/api/admin/catalog/industries", "POST", {
            ...input,
            slug: "food",
            title: "غذایی",
          }),
          ctx("industries"),
        )
      ).status,
    ).toBe(201);
    const item = (
      await (
        await GET(req("/api/admin/catalog/industries"), ctx("industries"))
      ).json()
    ).items[0];
    await Message.create({
      type: "contact",
      name: "نام",
      contact: "تماس",
      body: "متن",
      industry: item.id,
    });
    const c = ctx("industries", item.id) as {
      params: Promise<{ type: string; id: string }>;
    };
    expect(
      (
        await DELETE(
          req(`/api/admin/catalog/industries/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          c,
        )
      ).status,
    ).toBe(409);
    await Message.deleteMany({});
    expect(
      (
        await DELETE(
          req(`/api/admin/catalog/industries/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          c,
        )
      ).status,
    ).toBe(200);
  });
  it("paginates published entries in configured order and excludes drafts", async () => {
    await Category.insertMany(
      Array.from({ length: 13 }, (_, index) => ({
        title: `نمونه ${index}`,
        slug: `page-${index}`,
        status: "published",
        order: 13 - index,
      })),
    );
    await Category.create({
      title: "پیش‌نویس",
      slug: "draft-test",
      status: "draft",
    });
    const first = await listCatalog("categories", 1, true);
    const second = await listCatalog("categories", 2, true);
    expect(first.total).toBe(13);
    expect(first.items).toHaveLength(12);
    expect(second.items).toHaveLength(1);
    expect(first.items[0].order).toBe(1);
    expect(second.items[0].order).toBe(13);
  });
  it("links only existing public images and prevents deleting referenced media", async () => {
    const bytes = await sharp({
      create: { width: 32, height: 32, channels: 3, background: "#884422" },
    })
      .png()
      .toBuffer();
    const media = await createMedia(bytes, "example.png", "نمونه", "image/png");
    const payload = {
      ...input,
      slug: "image-test",
      image: media.id,
      seo: { ...input.seo, shareImage: media.id },
    };
    expect(
      (
        await POST(
          req("/api/admin/catalog/categories", "POST", payload),
          ctx("categories"),
        )
      ).status,
    ).toBe(400);
    await Media.updateOne({ _id: media.id }, { isPublic: true });
    expect(
      (
        await POST(
          req("/api/admin/catalog/categories", "POST", payload),
          ctx("categories"),
        )
      ).status,
    ).toBe(201);
    await expect(deleteMedia(media.id)).rejects.toThrow();
  });
});
