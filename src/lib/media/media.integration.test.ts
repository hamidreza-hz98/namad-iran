import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET as list, POST as upload } from "@/app/api/admin/media/route";
import {
  PATCH as update,
  DELETE as remove,
} from "@/app/api/admin/media/[id]/route";
import { GET as image } from "@/app/api/media/[id]/[size]/route";
import { Category, SiteSettings } from "@/lib/db/models";
import { Media } from "./model";
import { MAX_INPUT_BYTES, processImage } from "./service";

const uri = process.env.TEST_MONGODB_URI;
const origin = "http://localhost:3000";
let cookie = "";
let validPng: Buffer;
function req(
  path: string,
  method = "GET",
  body?: BodyInit,
  useCookie = true,
  originValue = origin,
  type?: string,
) {
  return new NextRequest(`${origin}${path}`, {
    method,
    headers: {
      origin: originValue,
      ...(useCookie ? { cookie } : {}),
      ...(type ? { "content-type": type } : {}),
    },
    body,
  });
}
function context(id: string) {
  return { params: Promise.resolve({ id }) };
}
function imageContext(id: string, size: string) {
  return { params: Promise.resolve({ id, size }) };
}
describe.skipIf(!uri)("image media with isolated MongoDB", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("media.admin", "testing-media-password");
    const response = await login(
      req(
        "/api/admin/login",
        "POST",
        JSON.stringify({
          username: "media.admin",
          password: "testing-media-password",
        }),
        false,
        origin,
        "application/json",
      ),
    );
    cookie = `${sessionCookieName}=${response.cookies.get(sessionCookieName)?.value}`;
    validPng = await sharp({
      create: { width: 1200, height: 600, channels: 3, background: "#bb8844" },
    })
      .png()
      .toBuffer();
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("checks signatures, input limits, decoded dimensions and WebP variants", async () => {
    await expect(processImage(Buffer.from("not an image"))).rejects.toThrow();
    await expect(
      processImage(
        Buffer.concat([
          Buffer.from([0xff, 0xd8, 0xff]),
          Buffer.from("garbage"),
        ]),
      ),
    ).rejects.toThrow();
    await expect(
      processImage(Buffer.alloc(MAX_INPUT_BYTES + 1)),
    ).rejects.toThrow();
    const huge = await sharp({
      create: { width: 6000, height: 5000, channels: 3, background: "#112233" },
    })
      .png()
      .toBuffer();
    await expect(processImage(huge)).rejects.toThrow();
    const result = await processImage(validPng);
    expect(result.variants.thumb.width).toBe(360);
    expect(result.variants.thumb.height).toBe(180);
    expect((await sharp(result.variants.large.data).metadata()).format).toBe(
      "webp",
    );
    for (const input of [
      await sharp(validPng).jpeg().toBuffer(),
      await sharp(validPng).webp().toBuffer(),
    ]) {
      const converted = await processImage(input);
      expect(
        (await sharp(converted.variants.medium.data).metadata()).format,
      ).toBe("webp");
    }
    const withMetadata = await sharp(validPng)
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();
    const cleaned = await processImage(withMetadata);
    expect(
      (await sharp(cleaned.variants.large.data).metadata()).exif,
    ).toBeUndefined();
  });
  it("authorizes uploads, protects private data, filters, edits and prevents deleting references", async () => {
    expect(
      (await list(req("/api/admin/media", "GET", undefined, false))).status,
    ).toBe(401);
    const form = new FormData();
    form.set(
      "file",
      new File([new Uint8Array(validPng)], "sample.png", { type: "image/png" }),
    );
    form.set("alt", "نمونه");
    expect(
      (
        await upload(
          req("/api/admin/media", "POST", form, true, "https://evil.example"),
        )
      ).status,
    ).toBe(403);
    const badForm = new FormData();
    badForm.set(
      "file",
      new File([new Uint8Array(validPng)], "fake.jpg", { type: "image/jpeg" }),
    );
    expect(
      (await upload(req("/api/admin/media", "POST", badForm))).status,
    ).toBe(400);
    const response = await upload(req("/api/admin/media", "POST", form));
    expect(response.status).toBe(201);
    const { id } = await response.json();
    const stored = await Media.findById(id).select("+variants.large.data");
    expect(stored.variants.large.data.subarray(0, 4).toString()).toBe("RIFF");
    expect(
      (
        await image(
          req(`/api/media/${id}/thumb`, "GET", undefined, false),
          imageContext(id, "thumb"),
        )
      ).status,
    ).toBe(404);
    const privateImage = await image(
      req(`/api/media/${id}/thumb`),
      imageContext(id, "thumb"),
    );
    expect(privateImage.status).toBe(200);
    expect(privateImage.headers.get("cache-control")).toContain("no-store");
    expect(privateImage.headers.get("content-type")).toBe("image/webp");
    const listing = await list(
      req("/api/admin/media?q=sample&type=image%2Fpng"),
    );
    const found = await listing.json();
    expect(found.total).toBe(1);
    expect(found.items[0].variants.large.data).toBeUndefined();
    expect(
      (await (await list(req("/api/admin/media?q=missing"))).json()).total,
    ).toBe(0);
    expect(
      (
        await (
          await list(req("/api/admin/media?from=2000-01-01&to=2099-01-01"))
        ).json()
      ).total,
    ).toBe(1);
    expect((await list(req("/api/admin/media?from=invalid"))).status).toBe(400);
    const edited = await update(
      req(
        `/api/admin/media/${id}`,
        "PATCH",
        JSON.stringify({ alt: "جدید", isPublic: true }),
        true,
        origin,
        "application/json",
      ),
      context(id),
    );
    expect(edited.status).toBe(200);
    const publicImage = await image(
      req(`/api/media/${id}/medium`, "GET", undefined, false),
      imageContext(id, "medium"),
    );
    expect(publicImage.status).toBe(200);
    expect(publicImage.headers.get("cache-control")).toContain("public");
    expect(publicImage.headers.get("cache-control")).toContain(
      "must-revalidate",
    );
    for (const size of ["thumb", "large"]) {
      const variant = await image(
        req(`/api/media/${id}/${size}`, "GET", undefined, false),
        imageContext(id, size),
      );
      expect(variant.status).toBe(200);
      expect(variant.headers.get("content-type")).toBe("image/webp");
      expect(variant.headers.get("cache-control")).toContain("must-revalidate");
    }
    expect(
      Buffer.from(await publicImage.arrayBuffer())
        .subarray(8, 12)
        .toString(),
    ).toBe("WEBP");
    await Category.create({ title: "دسته", slug: "test-category", image: id });
    expect(
      (await remove(req(`/api/admin/media/${id}`, "DELETE"), context(id)))
        .status,
    ).toBe(409);
    expect(
      (
        await update(
          req(
            `/api/admin/media/${id}`,
            "PATCH",
            JSON.stringify({ isPublic: false }),
            true,
            origin,
            "application/json",
          ),
          context(id),
        )
      ).status,
    ).toBe(409);
    await Category.deleteMany({});
    await SiteSettings.create({
      key: "site",
      staticSeo: { home: { shareImage: id } },
    });
    expect(
      (await remove(req(`/api/admin/media/${id}`, "DELETE"), context(id)))
        .status,
    ).toBe(409);
    await SiteSettings.deleteMany({});
    expect(
      (
        await remove(
          req(`/api/admin/media/${id}`, "DELETE", undefined, false),
          context(id),
        )
      ).status,
    ).toBe(401);
    expect(
      (await remove(req(`/api/admin/media/${id}`, "DELETE"), context(id)))
        .status,
    ).toBe(200);
    expect(await Media.findById(id)).toBeNull();
  });
});
