import { afterAll, beforeAll, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Taxonomy,
} from "@/lib/db/models";
import { listProducts } from "./products";
import { listServices } from "./services";
import { listPortfolio } from "./portfolio";
import { listCatalog } from "./catalog";
import { listTaxonomy } from "./taxonomy";

const uri = process.env.TEST_MONGODB_URI;
describe.skipIf(!uri)("admin filters across the complete collection", () => {
  beforeAll(async () => {
    if (
      !uri ||
      !/^mongodb:\/\/127\.0\.0\.1:\d+\/namad_test_[a-f0-9]+$/.test(uri)
    )
      throw new Error("Unsafe test URI");
    process.env.MONGODB_URI = uri;
    await mongoose.connect(uri);
    const models = [Category, Industry, Product, Project, Service, Taxonomy];
    for (const model of models) {
      for (let i = 0; i < 15; i++)
        await model.create({
          title: `آزمون جعبه ${i}`,
          slug: `filter-${i}`,
          status: "draft",
          order: i,
          kind: "material",
        });
      await model.create({
        title: "آزمون جعبه منتشر",
        slug: "filter-published",
        status: "published",
        order: 20,
        kind: "material",
      });
      await model.create({
        title: "نمونه (ویژه)",
        slug: "filter-special",
        status: "inactive",
        order: 21,
        kind: "material",
      });
    }
  });
  afterAll(async () => {
    if (
      mongoose.connection.readyState === 1 &&
      /^namad_test_[a-f0-9]+$/.test(mongoose.connection.name)
    )
      await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });
  it("filters before paginating, counts matches, and treats metacharacters literally in all six lists", async () => {
    const lists = [
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listProducts(page, false, f),
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listServices(page, false, f),
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listPortfolio(page, false, false, f),
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listCatalog("categories", page, false, f),
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listCatalog("industries", page, false, f),
      (page: number, f: { title: string; status: "" | "draft" | "inactive" }) =>
        listTaxonomy(page, f),
    ];
    for (const list of lists) {
      const first = await list(1, { title: "جعبه", status: "draft" });
      const second = await list(2, { title: "جعبه", status: "draft" });
      expect(first.total).toBe(15);
      expect(first.items).toHaveLength(12);
      expect(second.items).toHaveLength(3);
      expect(second.items.every((item) => item.status === "draft")).toBe(true);
      expect(
        (await list(1, { title: "(ویژه)", status: "inactive" })).total,
      ).toBe(1);
      expect((await list(1, { title: ".*", status: "" })).total).toBe(0);
    }
  });
});
