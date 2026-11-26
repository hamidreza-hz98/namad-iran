import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import sharp from "sharp";
import { PDFDocument, PDFName } from "pdf-lib";
import { NextRequest } from "next/server";
import { bootstrapAdmin } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { POST as login } from "@/app/api/admin/login/route";
import { POST as submit } from "@/app/api/forms/route";
import { GET as detail } from "@/app/api/admin/messages/[id]/route";
import { GET as download } from "@/app/api/admin/messages/[id]/attachments/[attachmentId]/route";
import { Message } from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { MessageAttachment } from "./model";
const uri = process.env.TEST_MONGODB_URI,
  origin = "http://localhost:3000";
let cookie = "",
  png: Buffer,
  pdf: Uint8Array;
const payload = {
  type: "inquiry",
  name: "مخاطب آزمایشی",
  contact: "attach@example.com",
  body: "درخواست آزمایشی حاوی پیوست",
  productType: "",
  industryName: "",
  product: "",
  service: "",
  sourcePath: "",
  website: "",
};
function req(path: string, auth = false) {
  return new NextRequest(origin + path, { headers: auth ? { cookie } : {} });
}
function multipart(
  files: File[],
  data: unknown = payload,
  requestOrigin = origin,
) {
  const form = new FormData();
  form.set("payload", JSON.stringify(data));
  for (const file of files) form.append("files", file);
  return new NextRequest(origin + "/api/forms", {
    method: "POST",
    headers: { origin: requestOrigin },
    body: form,
  });
}
const f = (name: string, type: string, bytes: Uint8Array) =>
  new File([new Uint8Array(bytes)], name, { type });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const downloadCtx = (id: string, attachmentId: string) => ({
  params: Promise.resolve({ id, attachmentId }),
});
describe.skipIf(!uri)("private inbound attachments", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    process.env.APP_ORIGIN = origin;
    await bootstrapAdmin("attachment.admin", "testing-attachment-password");
    const res = await login(
      new NextRequest(origin + "/api/admin/login", {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({
          username: "attachment.admin",
          password: "testing-attachment-password",
        }),
      }),
    );
    cookie = `${sessionCookieName}=${res.cookies.get(sessionCookieName)?.value}`;
    png = await sharp({
      create: { width: 100, height: 50, channels: 3, background: "#aa9966" },
    })
      .png()
      .toBuffer();
    const doc = await PDFDocument.create();
    doc.addPage();
    pdf = await doc.save();
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("rejects unsupported, spoofed, malformed, oversized, active PDF and disallowed form uploads", async () => {
    const active = await PDFDocument.create();
    active.addPage();
    active.catalog.set(PDFName.of("OpenAction"), PDFName.of("JavaScript"));
    let counter = 0;
    for (const file of [
      f("evil.exe", "application/octet-stream", png),
      f("fake.png", "image/png", Buffer.from("not a png")),
      f("spoof.jpg", "image/jpeg", png),
      f("broken.pdf", "application/pdf", Buffer.from("%PDF-1.4 fake %%EOF")),
      f("active.pdf", "application/pdf", await active.save()),
      f("huge.pdf", "application/pdf", Buffer.alloc(4 * 1024 * 1024 + 1)),
    ]) {
      expect(
        (
          await submit(
            multipart([file], {
              ...payload,
              contact: `invalid${counter++}@example.com`,
            }),
          )
        ).status,
      ).toBe(400);
    }
    expect(
      (
        await submit(
          multipart([
            f("a.png", "image/png", png),
            f("b.png", "image/png", png),
            f("c.png", "image/png", png),
            f("d.png", "image/png", png),
          ]),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          multipart([f("a.png", "image/png", png)], {
            ...payload,
            type: "contact",
            contact: "contact-test@example.com",
          }),
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await submit(
          multipart(
            [f("a.png", "image/png", png)],
            payload,
            "https://evil.example",
          ),
        )
      ).status,
    ).toBe(403);
    expect(await Message.countDocuments()).toBe(0);
    expect(await MessageAttachment.countDocuments()).toBe(0);
  });
  it("accepts images and PDF privately and returns only authorized matching downloads", async () => {
    const response = await submit(
      multipart(
        [
          f("../../طرح.png", "image/png", png),
          f("project.pdf", "application/pdf", pdf),
        ],
        { ...payload, contact: "success@example.com" },
      ),
    );
    expect(response.status).toBe(201);
    const message = await Message.findOne({
      contact: "success@example.com",
    }).lean();
    expect(message?.attachments).toHaveLength(2);
    expect(await Media.countDocuments()).toBe(0);
    const id = String(message?._id);
    const detailResponse = await detail(
      req(`/api/admin/messages/${id}`, true),
      ctx(id),
    );
    const result = await detailResponse.json();
    expect(result.attachments).toHaveLength(2);
    const image = result.attachments.find(
      (item: { contentType: string }) => item.contentType === "image/webp",
    );
    const document = result.attachments.find(
      (item: { contentType: string }) => item.contentType === "application/pdf",
    );
    expect(image.name).toBe("طرح.webp");
    expect(
      (await download(req("/", false), downloadCtx(id, image.id))).status,
    ).toBe(401);
    expect(
      (
        await download(
          req("/", true),
          downloadCtx(new mongoose.Types.ObjectId().toString(), image.id),
        )
      ).status,
    ).toBe(404);
    const webpResponse = await download(
      req("/", true),
      downloadCtx(id, image.id),
    );
    expect(webpResponse.status).toBe(200);
    expect(webpResponse.headers.get("cache-control")).toBe("private, no-store");
    expect(webpResponse.headers.get("content-disposition")).toMatch(
      /^attachment;/,
    );
    expect(webpResponse.headers.get("x-content-type-options")).toBe("nosniff");
    expect(
      (await sharp(Buffer.from(await webpResponse.arrayBuffer())).metadata())
        .format,
    ).toBe("webp");
    const pdfResponse = await download(
      req("/", true),
      downloadCtx(id, document.id),
    );
    expect(pdfResponse.status).toBe(200);
    expect(pdfResponse.headers.get("content-type")).toBe("application/pdf");
    expect(Buffer.from(await pdfResponse.arrayBuffer())).toEqual(
      Buffer.from(pdf),
    );
  });
});
