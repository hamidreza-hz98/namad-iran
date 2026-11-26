import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, POST } from "@/app/api/admin/banners/route";
import { PUT, DELETE } from "@/app/api/admin/banners/[id]/route";
import { createMedia, deleteMedia } from "@/lib/media/service";
import { Media } from "@/lib/media/model";
import { Banner } from "@/lib/db/models";
import { listBanners, safeBannerLink } from "./banners";
const uri = process.env.TEST_MONGODB_URI,
  origin = "http://localhost:3000";
let cookie = "";
function req(
  path: string,
  method = "GET",
  data?: unknown,
  auth = true,
  source = origin,
) {
  return new NextRequest(origin + path, {
    method,
    headers: {
      origin: source,
      ...(auth ? { cookie } : {}),
      ...(data ? { "content-type": "application/json" } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const input = {
  title: "بنر آزمایشی",
  slug: "sample",
  body: "متن آزمایشی",
  link: "/products",
  image: "",
  status: "draft",
  order: 2,
};
describe.skipIf(!uri)("managed banners", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("banner.admin", "testing-banner-password");
    await Banner.createIndexes();
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "banner.admin", password: "testing-banner-password" },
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
  it("validates links, authorization, visibility and preserves media references", async () => {
    for (const link of [
      "javascript:alert(1)",
      "//evil.example",
      "/\\evil.example",
      "/%2f%2fevil.example",
      "/%5cevil.example",
      "http://example.com",
      "https://user:pass@example.com",
      "/path\nfoo",
    ])
      expect(safeBannerLink(link)).toBe("");
    expect(safeBannerLink("/products?x=1")).toBe("/products?x=1");
    expect(safeBannerLink("https://example.com/")).toBe("https://example.com/");
    expect(
      (await GET(req("/api/admin/banners", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await POST(
          req(
            "/api/admin/banners",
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
          req("/api/admin/banners", "POST", {
            ...input,
            link: "javascript:alert(1)",
          }),
        )
      ).status,
    ).toBe(400);
    expect((await POST(req("/api/admin/banners", "POST", input))).status).toBe(
      201,
    );
    expect((await POST(req("/api/admin/banners", "POST", input))).status).toBe(
      409,
    );
    expect((await listBanners(1, true)).total).toBe(0);
    let item = (await (await GET(req("/api/admin/banners"))).json()).items[0];
    const png = await sharp({
      create: { width: 30, height: 30, channels: 3, background: "#123456" },
    })
      .png()
      .toBuffer();
    const image = await createMedia(png, "banner.png", "بنر", "image/png");
    const update = {
      ...input,
      image: image.id,
      status: "published",
      updatedAt: item.updatedAt,
    };
    expect(
      (
        await PUT(
          req(`/api/admin/banners/${item.id}`, "PUT", update),
          context(item.id),
        )
      ).status,
    ).toBe(400);
    await Media.updateOne({ _id: image.id }, { isPublic: true });
    expect(
      (
        await PUT(
          req(`/api/admin/banners/${item.id}`, "PUT", update),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await PUT(
          req(`/api/admin/banners/${item.id}`, "PUT", update),
          context(item.id),
        )
      ).status,
    ).toBe(409);
    expect((await listBanners(1, true)).items[0].image).toBe(image.id);
    await expect(deleteMedia(image.id)).rejects.toThrow();
    await Banner.create({
      title: "زودتر",
      slug: "first",
      status: "published",
      order: 1,
    });
    expect(
      (await listBanners(1, true)).items.map((entry) => entry.slug),
    ).toEqual(["first", "sample"]);
    item = (await (await GET(req("/api/admin/banners"))).json()).items.find(
      (entry: { slug: string }) => entry.slug === "sample",
    );
    expect(
      (
        await PUT(
          req(`/api/admin/banners/${item.id}`, "PUT", {
            ...input,
            status: "inactive",
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
    expect(
      (await listBanners(1, true)).items.map((entry) => entry.slug),
    ).toEqual(["first"]);
    item = (await (await GET(req("/api/admin/banners"))).json()).items.find(
      (entry: { slug: string }) => entry.slug === "sample",
    );
    expect(
      (
        await DELETE(
          req(`/api/admin/banners/${item.id}`, "DELETE", {
            updatedAt: item.updatedAt,
          }),
          context(item.id),
        )
      ).status,
    ).toBe(200);
  });
});
