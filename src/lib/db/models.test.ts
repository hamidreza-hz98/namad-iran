import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { connectDatabase } from "./connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  SiteSettings,
  Taxonomy,
  Message,
  Banner,
} from "./models";
import { getPublishedProductBySlug } from "./products";
import { ensureIndexes } from "./indexes";

const uri = process.env.TEST_MONGODB_URI;
describe.skipIf(!uri)("isolated MongoDB integration", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe integration test URI");
    process.env.MONGODB_URI = uri;
    await connectDatabase();
    await ensureIndexes();
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("validates required fields, slugs, enum values and explicit attribute references", async () => {
    await expect(
      new Product({
        title: "نمونه",
        slug: "bad slug",
        status: "invalid",
      }).validate(),
    ).rejects.toThrow();
    await expect(
      new Category({ slug: "valid-slug" }).validate(),
    ).rejects.toThrow();
    await expect(
      new Taxonomy({ title: "نوع", slug: "type", kind: "invalid" }).validate(),
    ).rejects.toThrow();
    await expect(
      new Message({
        type: "contact",
        name: "الف",
        contact: "۰۹۰۰",
        body: "پیام",
        status: "invalid",
      }).validate(),
    ).rejects.toThrow();
  });
  it("creates declared indexes, enforces slug uniqueness, and permits category-scoped taxonomy slugs", async () => {
    const category = await Category.create({ title: "جعبه", slug: "جعبه" });
    await expect(
      Category.create({ title: "دوم", slug: "جعبه" }),
    ).rejects.toMatchObject({ code: 11000 });
    await Taxonomy.create({ title: "مقوا", slug: "کاغذ", kind: "material" });
    await Taxonomy.create({
      title: "کاربرد",
      slug: "کاغذ",
      kind: "application",
    });
    await expect(
      Taxonomy.create({ title: "دوم", slug: "کاغذ", kind: "material" }),
    ).rejects.toMatchObject({ code: 11000 });
    expect(category.status).toBe("draft");
    expect(
      (await Product.collection.indexes()).some(
        (index: { name?: string }) =>
          index.name === "status_1_industries_1_order_1",
      ),
    ).toBe(true);
  });
  it("persists and updates content, links structured metadata, and hides drafts in the public repository", async () => {
    const industry = await Industry.create({ title: "غذایی", slug: "food" });
    const material = await Taxonomy.findOne({ slug: "کاغذ", kind: "material" });
    const item = await Product.create({
      title: "محصول",
      slug: "product",
      industries: [industry._id],
      materials: [material!._id],
    });
    expect(await getPublishedProductBySlug("product")).toBeNull();
    item.status = "published";
    item.title = "محصول ویرایش‌شده";
    await item.save();
    const found = await getPublishedProductBySlug("product");
    expect(found?.title).toBe("محصول ویرایش‌شده");
    expect(found?.industries[0].toString()).toBe(industry._id.toString());
    expect(item.createdAt).toBeInstanceOf(Date);
    expect(item.updatedAt.getTime()).toBeGreaterThanOrEqual(
      item.createdAt.getTime(),
    );
  });
  it("supports distinct models and singleton settings", async () => {
    await Project.create({ title: "پروژه", slug: "project" });
    await Service.create({ title: "خدمت", slug: "service" });
    await Banner.create({ title: "بنر", slug: "banner" });
    await SiteSettings.create({ key: "site" });
    await expect(SiteSettings.create({ key: "site" })).rejects.toMatchObject({
      code: 11000,
    });
    expect(await Project.countDocuments()).toBe(1);
  });
});
