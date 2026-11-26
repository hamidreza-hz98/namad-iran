import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { GET, PUT } from "@/app/api/admin/settings/route";
import { createMedia, deleteMedia } from "@/lib/media/service";
import { Media } from "@/lib/media/model";
import { SiteSettings } from "@/lib/db/models";
import { defaultSettings, parseSettings } from "./settings";
import siteCopyRegistry from "./site-copy-registry.json";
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
describe.skipIf(!uri)("settings and media", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("settings.admin", "testing-settings-password");
    await SiteSettings.createIndexes();
    const res = await login(
      req(
        "/api/admin/login",
        "POST",
        { username: "settings.admin", password: "testing-settings-password" },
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
  it("protects endpoints and validates unsafe channels and navigation", async () => {
    const input = defaultSettings();
    const legacySeo = { ...input.staticSeo } as Partial<typeof input.staticSeo>;
    delete legacySeo.consultation;
    delete legacySeo.inquiry;
    delete legacySeo.search;
    expect(
      parseSettings({ ...input, staticSeo: legacySeo }).staticSeo.consultation
        .title,
    ).toBe("");
    expect(
      (await GET(req("/api/admin/settings", "GET", undefined, false))).status,
    ).toBe(401);
    expect(
      (
        await PUT(
          req(
            "/api/admin/settings",
            "PUT",
            input,
            true,
            "https://evil.example",
          ),
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await PUT(
          req("/api/admin/settings", "PUT", {
            ...input,
            contact: { ...input.contact, mapUrl: "javascript:alert(1)" },
          }),
        )
      ).status,
    ).toBe(400);
    const formattedEntry = Object.entries(siteCopyRegistry).find(([, value]) =>
      value.default.includes("{current}"),
    );
    expect(formattedEntry).toBeDefined();
    expect(
      (
        await PUT(
          req("/api/admin/settings", "PUT", {
            ...input,
            siteCopy: { [formattedEntry![0]]: "متن بدون شماره" },
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req("/api/admin/settings", "PUT", {
            ...input,
            siteCopy: { "0000000000000000": "نامعتبر" },
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req("/api/admin/settings", "PUT", {
            ...input,
            navigation: input.navigation.map((entry, i) =>
              i ? entry : { ...entry, path: "https://evil.example" },
            ),
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await PUT(
          req("/api/admin/settings", "PUT", {
            ...input,
            logos: [
              {
                name: "لوگو",
                image: "a".repeat(24),
                active: true,
                permitted: false,
                order: 0,
              },
            ],
          }),
        )
      ).status,
    ).toBe(400);
  });
  it("updates with optimistic locking and protects logo and SEO references", async () => {
    const bytes = await sharp({
      create: { width: 20, height: 20, channels: 3, background: "#448866" },
    })
      .png()
      .toBuffer();
    const image = await createMedia(bytes, "logo.png", "لوگو", "image/png");
    const input = {
      ...defaultSettings(),
      home: { title: "عنوان تازه", description: "متن" },
      homeCopy: { storyTitle: "داستان جدید", galleryTitle: "گالری جدید" },
      siteCopy: { [Object.keys(siteCopyRegistry)[0]]: "متن آزمایشی" },
      contact: {
        ...defaultSettings().contact,
        phone: "۰۲۱۱۲۳۴۵۶۷۸",
        mapUrl: "https://maps.example.com/",
        messengers: [{ label: "پیام", url: "https://example.com/contact" }],
      },
      faqs: [{ question: "پرسش؟", answer: "پاسخ", active: true, order: 1 }],
      logos: [
        {
          name: "همکار",
          image: image.id,
          active: true,
          permitted: true,
          order: 0,
        },
      ],
    };
    expect((await PUT(req("/api/admin/settings", "PUT", input))).status).toBe(
      400,
    );
    await Media.updateOne({ _id: image.id }, { $set: { isPublic: true } });
    const created = await PUT(req("/api/admin/settings", "PUT", input));
    expect(created.status).toBe(200);
    const stored = await created.json();
    expect(stored.home.title).toBe("عنوان تازه");
    expect(stored.homeCopy).toEqual(input.homeCopy);
    expect(stored.siteCopy).toEqual(input.siteCopy);
    expect(stored.logos[0].permitted).toBe(true);
    await expect(deleteMedia(image.id)).rejects.toThrow();
    expect((await PUT(req("/api/admin/settings", "PUT", input))).status).toBe(
      409,
    );
    const updated = await PUT(
      req("/api/admin/settings", "PUT", {
        ...stored,
        logos: [{ ...stored.logos[0], active: false }],
        staticSeo: {
          ...stored.staticSeo,
          home: {
            title: "سئوی خانه",
            description: "توضیح",
            shareImage: image.id,
          },
        },
      }),
    );
    expect(updated.status).toBe(200);
    expect((await updated.json()).logos[0].active).toBe(false);
    await expect(deleteMedia(image.id)).rejects.toThrow();
    expect((await PUT(req("/api/admin/settings", "PUT", stored))).status).toBe(
      409,
    );
  });
});
