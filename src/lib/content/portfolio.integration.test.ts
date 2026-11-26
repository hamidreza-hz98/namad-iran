import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { Media } from "@/lib/media/model";
import { createMedia, deleteMedia } from "@/lib/media/service";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/portfolio/route";
import { PUT, DELETE } from "@/app/api/admin/portfolio/[id]/route";
import { Category, Project, Service } from "@/lib/db/models";
import { listPortfolio, publicPortfolio } from "./portfolio";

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
  title: "پروژه نمونه",
  slug: "project",
  shortDescription: "توضیح کوتاه",
  description: "توضیح کامل",
  category: "",
  industries: [],
  packagingTypes: [],
  applications: [],
  materials: [],
  printTechniques: [],
  services: [],
  images: [],
  featuredImage: "",
  badges: [],
  problem: "مسئله واقعی",
  solution: "",
  result: "",
  status: "draft",
  order: 4,
  featured: true,
  seo: { title: "", description: "", shareImage: "" },
};
describe.skipIf(!uri)("portfolio workflows", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("portfolio.admin", "testing-portfolio-password");
    await Promise.all([
      Project.createIndexes(),
      Category.createIndexes(),
      Service.createIndexes(),
    ]);
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "portfolio.admin", password: "testing-portfolio-password" },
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
  it("enforces permissions, CSRF, validation and unique slugs", async () => {
    expect(
      (
        await POST(
          req("/api/admin/portfolio", "POST", {
            ...input,
            catalogColor: "url(javascript:alert(1))",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await POST(
          req("/api/admin/portfolio", "POST", {
            ...input,
            catalogMaterial: "invalid",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await GET(req("/api/admin/portfolio", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/portfolio",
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
          req("/api/admin/portfolio", "POST", { ...input, slug: "bad slug" }),
        )
      ).status,
    ).toBe(400);
    expect(
      (await POST(req("/api/admin/portfolio", "POST", input))).status,
    ).toBe(201);
    expect(
      (await POST(req("/api/admin/portfolio", "POST", input))).status,
    ).toBe(409);
    expect(await publicPortfolio("project")).toBeNull();
  });
  it("handles stories, services, publication, featured order, stale edits and deletion", async () => {
    const service = await Service.create({
      title: "طراحی",
      slug: "design",
      status: "published",
    });
    let item = (await (await GET(req("/api/admin/portfolio"))).json()).items[0];
    const data = {
      ...input,
      status: "published",
      services: [String(service._id)],
      seo: { ...input.seo, title: "عنوان سئو" },
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/portfolio/${item.id}`, "PUT", {
            ...data,
            services: [new mongoose.Types.ObjectId().toString()],
          }),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req(`/api/admin/portfolio/${item.id}`, "PUT", data),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await PUT(
          req(`/api/admin/portfolio/${item.id}`, "PUT", data),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    const published = await publicPortfolio("project");
    expect(published?.problem).toBe("مسئله واقعی");
    expect(published?.solution).toBe("");
    expect(published?.serviceNames).toEqual(["طراحی"]);
    expect(published?.effectiveSeo.title).toBe("عنوان سئو");
    await Project.create({
      title: "دوم",
      slug: "second",
      status: "published",
      featured: true,
      order: 1,
    });
    expect(
      (await listPortfolio(1, true, true)).items.map((v) => v.slug),
    ).toEqual(["second", "project"]);
    item = (await (await GET(req("/api/admin/portfolio"))).json()).items.find(
      (v: { slug: string }) => v.slug === "project",
    );
    expect(
      (
        await PUT(
          req(`/api/admin/portfolio/${item.id}`, "PUT", {
            ...data,
            status: "inactive",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(await publicPortfolio("project")).toBeNull();
    expect(
      (await listPortfolio(1, true, true)).items.map((v) => v.slug),
    ).toEqual(["second"]);
    item = (await (await GET(req("/api/admin/portfolio"))).json()).items.find(
      (v: { slug: string }) => v.slug === "project",
    );
    expect(
      (
        await PUT(
          req(`/api/admin/portfolio/${item.id}`, "PUT", {
            ...data,
            title: "عنوان تازه",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect((await publicPortfolio("project"))?.effectiveSeo.title).toBe(
      "عنوان سئو",
    );
    item = (await (await GET(req("/api/admin/portfolio"))).json()).items.find(
      (v: { slug: string }) => v.slug === "project",
    );
    expect(
      (
        await DELETE(
          req(
            `/api/admin/portfolio/${item.id}`,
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
          req(`/api/admin/portfolio/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
  });
  it("validates public gallery images and protects referenced media", async () => {
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: "#334455" },
    })
      .png()
      .toBuffer();
    const image = await createMedia(
      bytes,
      "project.png",
      "تصویر پروژه",
      "image/png",
    );
    const withImage = {
      ...input,
      slug: "image-project",
      images: [image.id],
      featuredImage: image.id,
      status: "published",
    };
    expect(
      (await POST(req("/api/admin/portfolio", "POST", withImage))).status,
    ).toBe(400);
    await Media.updateOne({ _id: image.id }, { $set: { isPublic: true } });
    expect(
      (await POST(req("/api/admin/portfolio", "POST", withImage))).status,
    ).toBe(201);
    expect((await publicPortfolio("image-project"))?.media).toEqual([
      { id: image.id, alt: "تصویر پروژه" },
    ]);
    await expect(deleteMedia(image.id)).rejects.toThrow();
  });
});
