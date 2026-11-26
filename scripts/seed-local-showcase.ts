import env from "@next/env";
import mongoose from "mongoose";
import sharp from "sharp";
import { Category, Industry, Taxonomy, Product, Project, Service, Banner, Message, SiteSettings } from "../src/lib/db/models";
import { Media } from "../src/lib/media/model";
import { searchTokens } from "../src/lib/content/search-normalize";

env.loadEnvConfig(process.cwd());
const uri = process.env.MONGODB_URI;
if (!process.argv.includes("--apply") || !uri || !/^mongodb:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/namad_iran$/.test(uri))
  throw new Error("Requires --apply and the local namad_iran database.");
await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
try {
  const targets = [Media, Category, Industry, Taxonomy, Product, Project, Service, Banner, Message, SiteSettings];
  if ((await Promise.all(targets.map((model) => model.countDocuments()))).some(Boolean))
    throw new Error("Content already exists; no changes made.");

  const products = ["پاکت قهوه کرافت", "جعبه کرم گیاهی", "لیبل شیشه عسل", "قوطی چای معطر", "جعبه شکلات هدیه", "ساک دستی کرافت", "جعبه عطر لوکس", "جعبه غذای بیرون‌بر", "لیبل نوشیدنی انار", "غلاف صابون گیاهی", "کارتن ارسال محصول", "پاکت آجیل ایستاده"];
  const categories = ["پاکت و بسته انعطاف‌پذیر", "جعبه آرایشی", "لیبل و برچسب", "قوطی و بسته استوانه‌ای", "جعبه هدیه", "ساک دستی", "جعبه عطر", "بسته‌بندی غذایی", "لیبل نوشیدنی", "بسته‌بندی بهداشتی", "کارتن پستی", "پاکت خشکبار"];
  const industries = ["قهوه و نوشیدنی گرم", "آرایشی و زیبایی", "عسل و فرآورده‌های طبیعی", "چای و دمنوش", "شکلات و شیرینی", "فروشگاه و خرده‌فروشی", "عطر و ادکلن", "رستوران و غذای آماده", "نوشیدنی", "بهداشت و مراقبت", "فروش اینترنتی", "آجیل و خشکبار"];
  const services = ["طراحی ساختار بسته‌بندی", "طراحی گرافیک جعبه", "طراحی لیبل محصول", "طراحی بسته استوانه‌ای", "طراحی جعبه هدیه", "طراحی ساک دستی", "تکمیل چاپ طلاکوب", "نمونه‌سازی بسته غذایی", "مشاوره انتخاب متریال", "طراحی غلاف مقوایی", "طراحی کارتن ارسال", "آماده‌سازی فایل چاپ"];
  const taxonomies = {
    packagingType: ["جعبه تاشو", "پاکت ایستاده", "قوطی استوانه‌ای", "جعبه سخت", "ساک دستی", "لیبل چسب‌دار", "غلاف مقوایی", "کارتن پستی", "جعبه دسته‌دار", "پاکت زیپ‌دار"],
    application: ["عرضه فروشگاهی", "ارسال پستی", "هدیه سازمانی", "نگهداری مواد غذایی", "محافظت محصول", "معرفی برند", "بسته‌بندی لوکس", "مصرف روزانه", "بیرون‌بر", "نمایش محصول"],
    material: ["کاغذ کرافت", "مقوای ایندربرد", "مقوای گلاسه", "مقوای بازیافتی", "کارتن سه‌لایه", "کاغذ تحریر", "فیلم چندلایه", "کاغذ بافت‌دار", "مقوای سخت", "کاغذ پشت‌چسب‌دار"],
    printTechnique: ["چاپ افست", "چاپ دیجیتال", "چاپ فلکسو", "طلاکوب", "نقره‌کوب", "برجسته‌سازی", "یووی موضعی", "سلفون مات", "سلفون براق", "دایکات اختصاصی"],
  };
  const common = (title: string, slug: string, order: number, description = "") => ({ title, slug, order, status: "published", seo: {}, searchTokens: searchTokens(title, description) });
  const metadata = await sharp("public/demo-assets/packaging-contact-sheet.png").metadata();
  const width = Math.floor(metadata.width! / 4), height = Math.floor(metadata.height! / 3);
  const media = [];
  for (let i = 0; i < 12; i++) {
    const crop = await sharp("public/demo-assets/packaging-contact-sheet.png").extract({ left: (i % 4) * width, top: Math.floor(i / 4) * height, width, height }).png().toBuffer();
    await sharp(crop).toFile(`public/demo-assets/packaging-${i + 1}.png`);
    const variants: Record<string, { data: Buffer; width: number; height: number; size: number }> = {};
    for (const [name, size] of Object.entries({ thumb: 360, medium: 960, large: 1920 })) {
      const { data, info } = await sharp(crop).resize({ width: size, height: size, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      variants[name] = { data, width: info.width, height: info.height, size: data.length };
    }
    media.push(await Media.create({ filename: `demo-packaging-${i + 1}.webp`, originalType: "image/png", alt: `تصویر مفهومی ${products[i]}، ساخته‌شده با هوش مصنوعی`, isPublic: true, variants }));
  }
  const cats = [], inds = [];
  for (let i = 0; i < 12; i++) {
    const desc = `مجموعه‌ای از ایده‌های نمایشی برای ${categories[i]} با توجه به کاربرد، متریال و تجربه باز کردن بسته.`;
    cats.push(await Category.create({ ...common(categories[i], `sample-category-${i + 1}`, i, desc), description: desc, image: media[i]._id, motionVariant: i % 3 === 0 ? "pouch" : i % 3 === 1 ? "box" : "cylinder" }));
    inds.push(await Industry.create({ ...common(industries[i], `sample-industry-${i + 1}`, i), description: `راهکارهای مفهومی چاپ و بسته‌بندی برای حوزه ${industries[i]}.`, image: media[i]._id }));
  }
  const attrs: Record<string, mongoose.Types.ObjectId[]> = {};
  for (const [kind, names] of Object.entries(taxonomies)) {
    attrs[kind] = [];
    for (let i = 0; i < names.length; i++) attrs[kind].push((await Taxonomy.create({ ...common(names[i], `sample-${kind.toLowerCase()}-${i + 1}`, i), kind }))._id);
  }
  const madeServices = [], madeProducts = [];
  for (let i = 0; i < 12; i++) {
    const description = `این طرح مفهومی برای آزمایش سایت ساخته شده است. در ${products[i]} هماهنگی رنگ، انتخاب جنس و خوانایی اطلاعات روی بسته در نظر گرفته شده است. مشخصات و تصاویر صرفاً نمونه هستند.`;
    const shared = { category: cats[i]._id, industries: [inds[i]._id], packagingTypes: [attrs.packagingType[i % 10]], applications: [attrs.application[i % 10]], materials: [attrs.material[i % 10]], printTechniques: [attrs.printTechnique[i % 10]], images: [media[i]._id, media[(i + 1) % 12]._id], featuredImage: media[i]._id, shortDescription: `طرح مفهومی ${products[i]} برای نمایش قابلیت‌های چاپ و بسته‌بندی.`, description, featured: i < 6, catalogColor: ["#36574b", "#aa6b4d", "#b29a72"][i % 3], catalogMaterial: i % 3 === 0 ? "metallic" : "matte" };
    madeServices.push(await Service.create({ ...common(services[i], `sample-service-${i + 1}`, i, description), ...shared, stages: ["بررسی نیاز و کاربرد", "طراحی و انتخاب متریال", "آماده‌سازی برای چاپ"] }));
    madeProducts.push(await Product.create({ ...common(products[i], `sample-product-${i + 1}`, i, description), ...shared, badges: ["طرح مفهومی"] }));
  }
  for (let i = 0; i < 12; i++) {
    const title = `پروژه مفهومی ${products[i]}`;
    const description = `نمونه‌کار فرضی برای نمایش فرآیند طراحی ${products[i]}؛ این پروژه به مشتری واقعی نسبت داده نشده است.`;
    await Project.create({ ...common(title, `sample-project-${i + 1}`, i, description), shortDescription: description, description, category: cats[i]._id, industries: [inds[i]._id], materials: [attrs.material[i % 10]], images: [media[i]._id, media[(i + 1) % 12]._id], featuredImage: media[i]._id, services: [madeServices[i]._id], featured: i < 6, problem: "نیاز به بسته‌بندی قابل تشخیص و متناسب با محصول.", solution: "ترکیب رنگ، ساختار و متریال متناسب در یک طرح مفهومی.", result: "تصویری نمونه برای بررسی نمایش نمونه‌کار در سایت." });
    await Banner.create({ ...common(`ایده‌های ${categories[i]}`, `sample-banner-${i + 1}`, i), status: i < 3 ? "published" : "draft", body: `با ایده‌های مفهومی ${categories[i]} آشنا شوید.`, image: media[i]._id, link: "/products" });
    await Message.create({ type: ["contact", "consultation", "inquiry"][i % 3], name: `کاربر آزمایشی ${i + 1}`, contact: `sample${i + 1}@example.invalid`, body: `پیام ساختگی برای آزمایش پنل: درخواست اطلاعات درباره ${products[i]} و گزینه‌های طراحی و چاپ.`, industry: inds[i]._id, product: madeProducts[i]._id, service: madeServices[i]._id, status: ["new", "in_progress", "answered"][i % 3], sms: { state: "disabled", attempts: 0 } });
  }
  await SiteSettings.create({ key: "site", home: { title: "ایده‌های ماندگار برای چاپ و بسته‌بندی", description: "از ایده تا بسته‌بندی؛ مجموعه‌ای از طرح‌های مفهومی برای آشنایی با امکانات نماد ایران." }, about: { title: "درباره نماد ایران", description: "این متن و نمونه‌کارهای سایت برای نمایش و آزمایش آماده شده‌اند و باید با اطلاعات تأییدشده مجموعه جایگزین شوند." }, faqs: ["فرآیند طراحی بسته‌بندی چگونه آغاز می‌شود؟", "چه اطلاعاتی برای شروع طراحی لازم است؟", "آیا امکان انتخاب متریال وجود دارد؟", "تفاوت چاپ افست و دیجیتال چیست؟", "آیا می‌توان پیش از تولید نمونه دید؟", "برای بسته‌بندی مواد غذایی چه نکاتی مهم است؟", "چگونه ابعاد جعبه انتخاب می‌شود؟", "آیا طراحی لیبل هم انجام می‌شود؟", "زمان‌بندی پروژه چگونه مشخص می‌شود؟", "چطور درخواست مشاوره ثبت کنم؟"].map((question, order) => ({ question, answer: "برای بررسی شرایط هر پروژه از طریق فرم تماس درخواست خود را ثبت کنید. این پاسخ نمونه و قابل ویرایش است.", active: true, order })) });
  console.log("Created 12 media, categories, industries, products, services, projects, banners and messages; 40 attributes and 10 FAQs. All content is fictional.");
} finally { await mongoose.disconnect(); }
