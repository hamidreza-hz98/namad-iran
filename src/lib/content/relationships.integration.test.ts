import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Taxonomy,
} from "@/lib/db/models";
import { findRelated } from "./relationships";
const uri = process.env.TEST_MONGODB_URI;
const oid = (n: number) =>
  new mongoose.Types.ObjectId(n.toString(16).padStart(24, "0"));
const common = { status: "published", order: 1 };
describe.skipIf(!uri)("automatic relationships with MongoDB", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    await connectDatabase();
    await Category.create([
      { _id: oid(1), title: "دسته", slug: "cat", ...common },
      { _id: oid(2), title: "غیرفعال", slug: "off", status: "inactive" },
    ]);
    await Industry.create([
      { _id: oid(3), title: "صنعت", slug: "industry", ...common },
    ]);
    await Taxonomy.create([
      {
        _id: oid(4),
        title: "نوع",
        slug: "type",
        kind: "packagingType",
        ...common,
      },
      {
        _id: oid(5),
        title: "جنس",
        slug: "material",
        kind: "material",
        ...common,
      },
      {
        _id: oid(6),
        title: "تکنیک",
        slug: "technique",
        kind: "printTechnique",
        status: "inactive",
      },
    ]);
    await Product.create([
      {
        _id: oid(10),
        title: "مبدأ",
        slug: "source",
        ...common,
        category: oid(1),
        industries: [oid(3)],
        packagingTypes: [oid(4)],
        materials: [oid(5)],
        printTechniques: [oid(6)],
      },
      {
        _id: oid(11),
        title: "بیشترین",
        slug: "strong",
        ...common,
        order: 99,
        category: oid(1),
        industries: [oid(3)],
        packagingTypes: [oid(4)],
        materials: [oid(5)],
        printTechniques: [oid(6)],
      },
      {
        _id: oid(12),
        title: "مساوی یک",
        slug: "tie-a",
        ...common,
        category: oid(1),
      },
      {
        _id: oid(13),
        title: "مساوی دو",
        slug: "tie-b",
        ...common,
        category: oid(1),
      },
      {
        _id: oid(14),
        title: "مساوی زودتر",
        slug: "tie-first",
        ...common,
        order: 0,
        category: oid(1),
      },
      {
        _id: oid(15),
        title: "کم امتیاز",
        slug: "weak",
        ...common,
        industries: [oid(3)],
      },
      { _id: oid(16), title: "بی ربط", slug: "unrelated", ...common },
      {
        _id: oid(17),
        title: "پیش نویس",
        slug: "draft",
        status: "draft",
        category: oid(1),
      },
      {
        _id: oid(18),
        title: "دسته غیرفعال",
        slug: "hidden",
        ...common,
        category: oid(2),
        industries: [oid(3)],
      },
      {
        _id: oid(19),
        title: "فقط تکنیک غیرفعال",
        slug: "disabled-only",
        ...common,
        printTechniques: [oid(6)],
      },
    ]);
    await Project.create([
      {
        _id: oid(30),
        title: "پروژه خودکار",
        slug: "project",
        ...common,
        packagingTypes: [oid(4)],
        industries: [oid(3)],
      },
      {
        _id: oid(31),
        title: "پروژه نامرتبط",
        slug: "unrelated-project",
        ...common,
      },
      {
        _id: oid(32),
        title: "پروژه غیرفعال",
        slug: "inactive-project",
        status: "inactive",
        category: oid(1),
      },
    ]);
    await Service.create([
      {
        _id: oid(40),
        title: "خدمت خودکار",
        slug: "service",
        ...common,
        industries: [oid(3)],
      },
      { _id: oid(41), title: "خدمت دیگر", slug: "other-service", ...common },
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
  it("scores across dimensions before limiting, resolves ties and excludes hidden, inactive, self and zero-score items", async () => {
    const result = await findRelated("product", String(oid(10)));
    expect(result.products.map((item) => [item.slug, item.score])).toEqual([
      ["strong", 18],
      ["tie-first", 6],
      ["tie-a", 6],
      ["tie-b", 6],
    ]);
    expect(result.projects.map((item) => [item.slug, item.score])).toEqual([
      ["project", 9],
    ]);
    expect(result.products.some((item) => item.slug === "source")).toBe(false);
    expect(await findRelated("product", String(oid(16)))).toEqual({
      products: [],
      projects: [],
      services: [],
    });
    expect(await findRelated("product", "invalid")).toEqual({
      products: [],
      projects: [],
      services: [],
    });
  });
  it("matches projects to services and products without manual links and responds to attribute or publication changes", async () => {
    expect(
      (await findRelated("service", String(oid(40)))).projects.map((item) => [
        item.slug,
        item.score,
      ]),
    ).toEqual([["project", 4]]);
    const reverse = await findRelated("project", String(oid(30)));
    expect(reverse.services.map((item) => item.slug)).toEqual(["service"]);
    expect(reverse.products.map((item) => item.slug)).toContain("source");
    await Taxonomy.updateOne({ _id: oid(4) }, { status: "inactive" });
    expect(
      (await findRelated("product", String(oid(10)))).products[0].score,
    ).toBe(13);
    await Industry.updateOne({ _id: oid(3) }, { status: "inactive" });
    expect((await findRelated("service", String(oid(40)))).projects).toEqual(
      [],
    );
    await Category.updateOne({ _id: oid(1) }, { status: "inactive" });
    expect((await findRelated("product", String(oid(10)))).products).toEqual(
      [],
    );
    await Project.updateOne({ _id: oid(30) }, { status: "inactive" });
    expect(await findRelated("project", String(oid(30)))).toEqual({
      products: [],
      projects: [],
      services: [],
    });
  });
});
