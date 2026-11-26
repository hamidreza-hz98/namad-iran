import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/taxonomy/route";
import { PUT, DELETE } from "@/app/api/admin/taxonomy/[id]/route";
import { Product, Taxonomy } from "@/lib/db/models";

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
  title: "مقوا",
  slug: "مقوا",
  kind: "material",
  status: "draft",
  order: 4,
  seo: { title: "", description: "", shareImage: "" },
};
describe.skipIf(!uri)("content workflows with isolated MongoDB", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("content.admin", "testing-content-password");
    await Taxonomy.createIndexes();
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "content.admin", password: "testing-content-password" },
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
  it("enforces authorization, origin, validation and duplicate slug constraints", async () => {
    expect(
      (await GET(req("/api/admin/taxonomy", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/taxonomy",
            "POST",
            input,
            true,
            "https://evil.example",
          ),
        )
      ).status,
    ).toBe(403);
    const invalid = await POST(
      req("/api/admin/taxonomy", "POST", {
        ...input,
        slug: "bad slug",
        order: -1,
      }),
    );
    expect(invalid.status).toBe(400);
    const errors = await invalid.json();
    expect(errors.fields.slug).toBeDefined();
    expect(errors.fields.order).toBeDefined();
    expect((await POST(req("/api/admin/taxonomy", "POST", input))).status).toBe(
      201,
    );
    expect((await POST(req("/api/admin/taxonomy", "POST", input))).status).toBe(
      409,
    );
  });
  it("retains overrides, generates defaults, persists order/status and rejects stale edits and referenced deletion", async () => {
    let result = await (await GET(req("/api/admin/taxonomy"))).json();
    let item = result.items[0];
    expect(item.effectiveSeo.title).toBe("مقوا | نماد ایران");
    const custom = {
      ...input,
      title: "مقوای ویژه",
      status: "published",
      order: 2,
      seo: { ...input.seo, title: "عنوان سفارشی" },
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/taxonomy/${item.id}`, "PUT", custom),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await PUT(
          req(`/api/admin/taxonomy/${item.id}`, "PUT", custom),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    result = await (await GET(req("/api/admin/taxonomy"))).json();
    item = result.items[0];
    expect(item.status).toBe("published");
    expect(item.order).toBe(2);
    expect(item.effectiveSeo.title).toBe("عنوان سفارشی");
    expect(item.effectiveSeo.description).toContain("مقوای ویژه");
    const badImage = await PUT(
      req(`/api/admin/taxonomy/${item.id}`, "PUT", {
        ...custom,
        updatedAt: item.updatedAt,
        seo: {
          ...custom.seo,
          shareImage: new mongoose.Types.ObjectId().toString(),
        },
      }),
      context(item.id),
    );
    expect(badImage.status).toBe(400);
    expect((await badImage.json()).fields["seo.shareImage"]).toBeDefined();
    const disabled = await PUT(
      req(`/api/admin/taxonomy/${item.id}`, "PUT", {
        ...custom,
        title: "مقوای دیگر",
        status: "inactive",
        updatedAt: item.updatedAt,
      }),
      context(item.id),
    );
    expect(disabled.status).toBe(200);
    item = (await (await GET(req("/api/admin/taxonomy"))).json()).items[0];
    expect(item.status).toBe("inactive");
    expect(item.effectiveSeo.title).toBe("عنوان سفارشی");
    await Product.create({
      title: "محصول",
      slug: "item",
      materials: [item.id],
    });
    expect(
      (
        await DELETE(
          req(`/api/admin/taxonomy/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    await Product.deleteMany({});
    expect(
      (
        await DELETE(
          req(
            `/api/admin/taxonomy/${item.id}`,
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
          req(`/api/admin/taxonomy/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
  });
});
