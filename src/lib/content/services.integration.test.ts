import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/services/route";
import { PUT, DELETE } from "@/app/api/admin/services/[id]/route";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Taxonomy,
} from "@/lib/db/models";
import { industryJourney, getPublishedIndustry } from "./catalog";
import { publicService } from "./services";
const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
let cookie = "";
function req(
  path: string,
  method = "GET",
  data?: unknown,
  authorized = true,
  requestOrigin = origin,
) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      origin: requestOrigin,
      ...(authorized ? { cookie } : {}),
      ...(data ? { "content-type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const input = {
  title: "خدمت نمونه",
  slug: "design",
  shortDescription: "معرفی",
  description: "توضیح",
  category: "",
  industries: [],
  packagingTypes: [],
  applications: [],
  materials: [],
  printTechniques: [],
  images: [],
  featuredImage: "",
  badges: [],
  status: "draft",
  order: 1,
  featured: false,
  stages: ["مرحله اول"],
  seo: { title: "", description: "", shareImage: "" },
};
describe.skipIf(!uri)("service and industry workflows", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("services.admin", "testing-service-password");
    await Promise.all([
      Category.createIndexes(),
      Industry.createIndexes(),
      Service.createIndexes(),
    ]);
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "services.admin", password: "testing-service-password" },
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
  it("enforces permissions, CSRF, stage validation and unique slugs", async () => {
    expect(
      (await GET(req("/api/admin/services", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/services",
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
          req("/api/admin/services", "POST", {
            ...input,
            stages: ["x".repeat(501)],
          }),
        )
      ).status,
    ).toBe(400);
    expect((await POST(req("/api/admin/services", "POST", input))).status).toBe(
      201,
    );
    expect((await POST(req("/api/admin/services", "POST", input))).status).toBe(
      409,
    );
    expect(await publicService("design")).toBeNull();
  });
  it("publishes and edits services, protects references, and limits industry journeys to eligible records", async () => {
    const industry = await Industry.create({
      title: "صنعت واقعی",
      slug: "food",
      status: "published",
    });
    const category = await Category.create({
      title: "جعبه",
      slug: "box",
      status: "published",
    });
    const material = await Taxonomy.create({
      title: "کاغذ",
      slug: "paper",
      kind: "material",
      status: "published",
    });
    const ids = {
      industries: [String(industry._id)],
      category: String(category._id),
      materials: [String(material._id)],
    };
    let item = (await (await GET(req("/api/admin/services"))).json()).items[0];
    const data = {
      ...input,
      ...ids,
      status: "published",
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/services/${item.id}`, "PUT", {
            ...data,
            materials: [String(industry._id)],
          }),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req(`/api/admin/services/${item.id}`, "PUT", data),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await PUT(
          req(`/api/admin/services/${item.id}`, "PUT", data),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    const published = await publicService("design");
    expect(published?.stages).toEqual(["مرحله اول"]);
    expect(published?.industryLinks).toEqual([
      { title: "صنعت واقعی", slug: "food" },
    ]);
    expect(published?.effectiveSeo.title).toBe("خدمت نمونه | نماد ایران");
    await Product.create({
      title: "محصول مرتبط",
      slug: "product",
      status: "published",
      industries: [industry._id],
    });
    await Project.create({
      title: "پروژه مرتبط",
      slug: "project",
      status: "published",
      industries: [industry._id],
      services: [item.id],
    });
    await Product.create({
      title: "پیش‌نویس",
      slug: "draft-product",
      status: "draft",
      industries: [industry._id],
    });
    const journey = await industryJourney(String(industry._id), 1);
    expect(
      journey.map((group) => group.items.map((entry) => entry.slug)),
    ).toEqual([["product"], ["project"], ["design"]]);
    item = (await (await GET(req("/api/admin/services"))).json()).items[0];
    expect(
      (
        await DELETE(
          req(`/api/admin/services/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    expect(
      (
        await PUT(
          req(`/api/admin/services/${item.id}`, "PUT", {
            ...data,
            slug: "new-design",
            title: "خدمت ویرایش‌شده",
            seo: { ...data.seo, title: "سئوی خدمت" },
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(await publicService("design")).toBeNull();
    expect((await publicService("new-design"))?.effectiveSeo.title).toBe(
      "سئوی خدمت",
    );
    item = (await (await GET(req("/api/admin/services"))).json()).items[0];
    expect(
      (
        await PUT(
          req(`/api/admin/services/${item.id}`, "PUT", {
            ...data,
            status: "inactive",
            slug: "new-design",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(await publicService("new-design")).toBeNull();
    expect(
      (await industryJourney(String(industry._id), 1))[2].items,
    ).toHaveLength(0);
    await Industry.updateOne({ _id: industry._id }, { status: "inactive" });
    expect(await getPublishedIndustry("food")).toBeNull();
  });
});
