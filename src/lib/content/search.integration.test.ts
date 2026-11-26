import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import { Category, Product, Project, Service } from "@/lib/db/models";
import { searchTokens } from "./search-normalize";
import { searchContent } from "./search";
const uri = process.env.TEST_MONGODB_URI;
describe.skipIf(!uri)("indexed search", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    await connectDatabase();
    await Promise.all([
      Category.createIndexes(),
      Product.createIndexes(),
      Project.createIndexes(),
      Service.createIndexes(),
    ]);
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("finds normalized prefixes across types while excluding inactive categories and content", async () => {
    const categoryImage = new mongoose.Types.ObjectId();
    const productImage = new mongoose.Types.ObjectId();
    const category = await Category.create({
      title: "کارتن",
      slug: "carton",
      status: "published",
      searchTokens: searchTokens("کارتن"),
      image: categoryImage,
    });
    const hidden = await Category.create({
      title: "مخفی",
      slug: "hidden",
      status: "inactive",
      searchTokens: searchTokens("مخفی"),
    });
    await Product.create([
      {
        title: "کارتن لمینتی",
        slug: "box",
        status: "published",
        category: category._id,
        searchTokens: searchTokens("کارتن لمینتی"),
        featuredImage: productImage,
        images: [productImage],
      },
      {
        title: "کارتن مخفی",
        slug: "blocked",
        status: "published",
        category: hidden._id,
        searchTokens: searchTokens("کارتن مخفی"),
      },
      {
        title: "کارتن پیش نویس",
        slug: "draft",
        status: "draft",
        searchTokens: searchTokens("کارتن پیش نویس"),
      },
    ]);
    await Project.create({
      title: "پروژه کارتن",
      slug: "project",
      status: "published",
      searchTokens: searchTokens("پروژه کارتن"),
    });
    await Service.create({
      title: "طراحی کارتن",
      slug: "service",
      status: "published",
      searchTokens: searchTokens("طراحی کارتن"),
    });
    const result = await searchContent("كارت", 1);
    expect(result.items.find((item) => item.type === "category")?.image).toBe(
      String(categoryImage),
    );
    expect(result.items.find((item) => item.type === "product")?.image).toBe(
      String(productImage),
    );
    expect(result.items.map((item) => item.type)).toEqual([
      "category",
      "product",
      "project",
      "service",
    ]);
    expect(
      (await searchContent("كارتن لمين", 1)).items.map((item) => item.slug),
    ).toEqual(["box"]);
    expect((await searchContent("بی‌ربط", 1)).items).toEqual([]);
    await Category.updateOne({ _id: category._id }, { status: "inactive" });
    expect(
      (await searchContent("کارتن", 1)).items.map((item) => item.slug),
    ).toEqual(["project", "service"]);
    await Service.updateOne(
      { slug: "service" },
      { title: "طراحی جعبه", searchTokens: searchTokens("طراحی جعبه") },
    );
    expect(
      (await searchContent("کارتن", 1)).items.map((item) => item.slug),
    ).toEqual(["project"]);
    const plan = await Product.find({
      status: "published",
      searchTokens: { $all: ["کارت"] },
    }).explain("executionStats");
    expect(JSON.stringify(plan)).toContain("searchTokens");
  });
  it("backfills old records idempotently without modifying their timestamp", async () => {
    const item = await Product.create({
      title: "جعبه قدیمی",
      slug: "legacy",
      status: "published",
    });
    expect((await searchContent("قدیمی", 1)).items).toHaveLength(0);
    const execute = promisify(execFile);
    const args = [
      "node_modules/tsx/dist/cli.mjs",
      "scripts/reindex-search.ts",
      "--apply",
    ];
    await execute(process.execPath, args, {
      env: { ...process.env, MONGODB_URI: uri },
      timeout: 30000,
    });
    await execute(process.execPath, args, {
      env: { ...process.env, MONGODB_URI: uri },
      timeout: 30000,
    });
    expect(
      (await searchContent("قدیمی", 1)).items.map((entry) => entry.slug),
    ).toEqual(["legacy"]);
    expect((await Product.findById(item._id).lean())?.updatedAt.getTime()).toBe(
      item.updatedAt.getTime(),
    );
  });
});
