import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Taxonomy,
} from "@/lib/db/models";
import { listFiltered } from "./listing";
import { parseListing } from "./listing-query";
const uri = process.env.TEST_MONGODB_URI;
describe.skipIf(!uri)("filtered listings", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    await connectDatabase();
    const industry = await Industry.create({
      title: "غذایی",
      slug: "food",
      status: "published",
    });
    const unused = await Industry.create({
      title: "استفاده نشده",
      slug: "unused",
      status: "published",
    });
    const hiddenIndustry = await Industry.create({
      title: "مخفی",
      slug: "hidden",
      status: "inactive",
    });
    const pack = await Taxonomy.create({
      title: "جعبه",
      slug: "box",
      kind: "packagingType",
      status: "published",
    });
    const mat = await Taxonomy.create({
      title: "مقوا",
      slug: "paper",
      kind: "material",
      status: "published",
    });
    const app = await Taxonomy.create({
      title: "خوراکی",
      slug: "edible",
      kind: "application",
      status: "published",
    });
    const technique = await Taxonomy.create({
      title: "افست",
      slug: "offset",
      kind: "printTechnique",
      status: "published",
    });
    const category = await Category.create({
      title: "نهان",
      slug: "hidden-category",
      status: "inactive",
    });
    await Product.create([
      {
        title: "منتخب",
        slug: "featured",
        status: "published",
        order: 5,
        featured: true,
        industries: [industry._id],
        packagingTypes: [pack._id],
        materials: [mat._id],
        applications: [app._id],
        printTechniques: [technique._id],
      },
      {
        title: "عادی",
        slug: "regular",
        status: "published",
        order: 1,
        industries: [industry._id],
        materials: [mat._id],
      },
      {
        title: "نهان",
        slug: "blocked",
        status: "published",
        category: category._id,
        industries: [unused._id],
      },
      {
        title: "پیش‌نویس",
        slug: "draft",
        status: "draft",
        industries: [unused._id],
      },
      {
        title: "ویژگی پنهان",
        slug: "hidden-attribute",
        status: "published",
        industries: [hiddenIndustry._id],
      },
    ]);
    await Project.create([
      {
        title: "پروژه اول",
        slug: "p1",
        status: "published",
        industries: [industry._id],
        packagingTypes: [pack._id],
        materials: [mat._id],
        printTechniques: [technique._id],
      },
      { title: "پروژه دوم", slug: "p2", status: "published" },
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
  it("combines filters and exposes only used, published values from eligible items", async () => {
    const result = await listFiltered(
      "products",
      parseListing("products", {
        industry: "food",
        packaging: "box",
        material: "paper",
        application: "edible",
        technique: "offset",
      }),
    );
    expect(result.items.map((item) => item.slug)).toEqual(["featured"]);
    expect(result.total).toBe(1);
    expect(result.choices.industry).toEqual([{ title: "غذایی", slug: "food" }]);
    expect(
      (
        await listFiltered(
          "portfolio",
          parseListing("portfolio", {
            industry: "food",
            packaging: "box",
            material: "paper",
            technique: "offset",
          }),
        )
      ).items.map((item) => item.slug),
    ).toEqual(["p1"]);
    expect(
      (
        await listFiltered(
          "products",
          parseListing("products", { industry: "hidden" }),
        )
      ).invalid,
    ).toBe(true);
    expect(
      (
        await listFiltered(
          "products",
          parseListing("products", { industry: "unused" }),
        )
      ).invalid,
    ).toBe(true);
  });
  it("sorts featured, newest and admin order, paginates and responds to changes", async () => {
    const ordered = await listFiltered(
      "products",
      parseListing("products", {}),
    );
    expect(ordered.items.map((item) => item.slug)).toContain("regular");
    const featured = await listFiltered(
      "products",
      parseListing("products", { sort: "featured" }),
    );
    expect(featured.items[0].slug).toBe("featured");
    const newest = await listFiltered(
      "products",
      parseListing("products", { sort: "newest" }),
    );
    expect(newest.items[0].slug).toBe("hidden-attribute");
    for (let i = 0; i < 13; i++)
      await Product.create({
        title: `صفحه ${i}`,
        slug: `pagination-${i}`,
        status: "published",
        order: 100 + i,
      });
    const second = await listFiltered(
      "products",
      parseListing("products", { page: "2" }),
    );
    expect(second.items.length).toBeGreaterThan(0);
    expect(second.total).toBe(16);
    await Taxonomy.updateOne({ slug: "box" }, { status: "inactive" });
    expect(
      (
        await listFiltered(
          "products",
          parseListing("products", { packaging: "box" }),
        )
      ).invalid,
    ).toBe(true);
    expect(
      (
        await listFiltered("portfolio", parseListing("portfolio", {}))
      ).items.map((item) => item.slug),
    ).toContain("p2");
  });
});
