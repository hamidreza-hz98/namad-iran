import mongoose from "mongoose";
import sharp from "sharp";
import { demoTarget } from "../src/lib/demo/guard";
import { searchTokens } from "../src/lib/content/search-normalize";
import {
  Category,
  Industry,
  Taxonomy,
  Product,
  Project,
  Service,
  Banner,
  SiteSettings,
} from "../src/lib/db/models";
import { Media } from "../src/lib/media/model";

const objectId = (n: number) =>
  new mongoose.Types.ObjectId(n.toString(16).padStart(24, "0"));
try {
  if (!process.argv.includes("--apply"))
    throw new Error("Demo seed is opt-in: pass --apply.");
  const uri = process.env.MONGODB_URI;
  const dbName = demoTarget(uri, process.env.NODE_ENV);
  await mongoose.connect(uri!, {
    autoIndex: false,
    autoCreate: false,
    serverSelectionTimeoutMS: 5000,
  });
  const db = mongoose.connection.db!;
  // Do not inspect or overwrite individual existing records: refuse any existing user collection.
  const collections = await db
    .listCollections({}, { nameOnly: true })
    .toArray();
  if (collections.some((collection) => !collection.name.startsWith("system.")))
    throw new Error("Demo database is not empty; no records were written.");
  const svg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="1200" height="900" fill="#ae7d58"/><rect x="255" y="170" width="690" height="560" rx="42" fill="#e9d5b3"/><rect x="330" y="245" width="540" height="410" rx="24" fill="#1b3730"/><text x="600" y="475" font-size="80" fill="#fff" text-anchor="middle">DEMO</text></svg>',
  );
  const variants: Record<
    string,
    { data: Buffer; width: number; height: number; size: number }
  > = {};
  for (const [name, width] of Object.entries({
    thumb: 360,
    medium: 960,
    large: 1920,
  })) {
    const { data, info } = await sharp(svg)
      .resize({ width, height: width, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 78 })
      .toBuffer({ resolveWithObject: true });
    variants[name] = {
      data,
      width: info.width,
      height: info.height,
      size: data.length,
    };
  }
  const media = objectId(1),
    category = objectId(2),
    industry = objectId(3),
    material = objectId(4),
    service = objectId(5);
  await Media.create({
    _id: media,
    filename: "demo-illustration.webp",
    originalType: "image/webp",
    alt: "تصویرسازی نمایشی بسته‌بندی",
    isPublic: true,
    variants,
  });
  const common = { status: "published", order: 0, seo: {} };
  await Category.create({
    _id: category,
    ...common,
    title: "جعبه نمایشی",
    slug: "demo-boxes",
    description: "این دسته صرفاً داده آزمایشی است.",
    image: media,
    searchTokens: searchTokens("جعبه نمایشی"),
  });
  await Industry.create({
    _id: industry,
    ...common,
    title: "صنعت نمایشی",
    slug: "demo-industry",
    description: "صرفاً برای آزمایش سایت",
    image: media,
  });
  await Taxonomy.create({
    _id: material,
    ...common,
    kind: "material",
    title: "مقوای نمایشی",
    slug: "demo-board",
  });
  const shared = {
    ...common,
    category,
    industries: [industry],
    materials: [material],
    images: [media],
    featuredImage: media,
    featured: true,
    shortDescription: "داده و تصویر صرفاً نمایشی برای آزمایش سایت.",
    description:
      "این مورد یک نمونه آزمایشی است و به مشتری واقعی نسبت داده نمی‌شود.",
    catalogColor: "#506b5d",
    catalogMaterial: "matte",
  };
  await Service.create({
    _id: service,
    ...shared,
    title: "خدمت نمایشی",
    slug: "demo-service",
    stages: ["مرحله نمایشی"],
    searchTokens: searchTokens("خدمت نمایشی"),
  });
  await Product.create({
    _id: objectId(6),
    ...shared,
    title: "محصول نمایشی",
    slug: "demo-product",
    searchTokens: searchTokens("محصول نمایشی"),
  });
  await Project.create({
    _id: objectId(7),
    ...shared,
    title: "نمونه‌کار نمایشی",
    slug: "demo-project",
    services: [service],
    searchTokens: searchTokens("نمونه کار نمایشی"),
  });
  await Banner.create({
    _id: objectId(8),
    ...common,
    title: "بنر نمایشی",
    slug: "demo-banner",
    body: "صرفاً برای آزمایش سایت",
    image: media,
    link: "/products",
  });
  await SiteSettings.create({
    key: "site",
    home: {
      title: "نمایش آزمایشی نماد ایران",
      description: "این محتوای نمایشی است.",
    },
    about: {
      title: "درباره نمونه نمایشی",
      description: "اطلاعات این محیط صرفاً آزمایشی است.",
    },
    faqs: [
      {
        question: "این داده چیست؟",
        answer: "این محتوا فقط برای آزمایش است.",
        active: true,
        order: 0,
      },
    ],
  });
  console.log(`Demo records created in ${dbName}. This data is fictional.`);
} catch (error) {
  console.error(
    error instanceof Error && /^(Demo seed|Demo database)/.test(error.message)
      ? error.message
      : "Demo seed failed. The target may contain partial demo data; inspect it before retrying.",
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
