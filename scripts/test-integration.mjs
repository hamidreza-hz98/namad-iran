import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { randomBytes } from "node:crypto";
import { strict as assert } from "node:assert";

// A private standalone mongod, never the developer's existing database.
const root = resolve(tmpdir());
const dir = await mkdtemp(join(root, "namad-mongo-test-"));
const listener = createServer();
await new Promise((res, rej) =>
  listener.once("error", rej).listen(0, "127.0.0.1", res),
);
const port = listener.address().port;
await new Promise((res) => listener.close(res));
const mongod = spawn(
  process.env.MONGOD_PATH || "mongod",
  [
    "--dbpath",
    dir,
    "--bind_ip",
    "127.0.0.1",
    "--port",
    String(port),
    "--quiet",
  ],
  { stdio: "ignore", windowsHide: true },
);
let launchError;
mongod.on("error", (error) => {
  launchError = error;
});
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (launchError || mongod.exitCode !== null) break;
    try {
      const { default: mongoose } = await import("mongoose");
      const { MongoClient } = mongoose.mongo;
      const probe = new MongoClient(`mongodb://127.0.0.1:${port}`, {
        serverSelectionTimeoutMS: 250,
      });
      try {
        await probe.connect();
        ready = true;
      } finally {
        await probe.close();
      }
      if (ready) break;
    } catch {
      await new Promise((res) => setTimeout(res, 200));
    }
  }
  if (!ready)
    throw new Error(
      "Could not start isolated mongod. Set MONGOD_PATH to a MongoDB server executable.",
    );
  const uri = `mongodb://127.0.0.1:${port}/namad_test_${randomBytes(10).toString("hex")}`;
  const vitest = spawn(
    process.execPath,
    [
      "node_modules/vitest/vitest.mjs",
      "run",
      "src/lib/db/models.test.ts",
      "src/lib/auth/auth.integration.test.ts",
      "src/lib/media/media.integration.test.ts",
      "src/lib/video/video.integration.test.ts",
      "src/lib/content/admin-list-filter.integration.test.ts",
      "src/lib/content/taxonomy.integration.test.ts",
      "src/lib/content/catalog.integration.test.ts",
      "src/lib/content/products.integration.test.ts",
      "src/lib/content/portfolio.integration.test.ts",
      "src/lib/content/services.integration.test.ts",
      "src/lib/content/relationships.integration.test.ts",
      "src/lib/content/settings.integration.test.ts",
      "src/lib/content/inbound.integration.test.ts",
      "src/lib/attachments/attachments.integration.test.ts",
      "src/lib/sms/sms.integration.test.ts",
      "src/lib/content/search.integration.test.ts",
      "src/lib/content/listing.integration.test.ts",
      "src/lib/content/banners.integration.test.ts",
      "--no-file-parallelism",
    ],
    {
      stdio: "inherit",
      env: { ...process.env, TEST_MONGODB_URI: uri },
      windowsHide: true,
    },
  );
  const code = await new Promise((res, rej) => {
    vitest.once("error", rej);
    vitest.once("exit", res);
  });
  if (code !== 0) throw new Error("MongoDB integration tests failed.");

  // Exercise the actual Next.js HTTP boundary with disposable credentials and database.
  const httpListener = createServer();
  await new Promise((res, rej) =>
    httpListener.once("error", rej).listen(0, "127.0.0.1", res),
  );
  const httpPort = httpListener.address().port;
  await new Promise((res) => httpListener.close(res));
  const origin = `http://127.0.0.1:${httpPort}`;
  const env = {
    ...process.env,
    MONGODB_URI: uri,
    APP_ORIGIN: origin,
    ADMIN_USERNAME: "admin.test",
    ADMIN_PASSWORD: "temporary-testing-passphrase",
    SMS_PROVIDER: "mock",
    SMS_ADMIN_PHONE: "+989123456789",
  };
  const boot = spawn(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "scripts/bootstrap-admin.ts", "--apply"],
    { env, stdio: "ignore", windowsHide: true },
  );
  const bootCode = await new Promise((res, rej) => {
    boot.once("error", rej);
    boot.once("exit", res);
  });
  if (bootCode !== 0) throw new Error("Isolated admin bootstrap failed.");
  const app = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(httpPort),
    ],
    { env, stdio: "ignore", windowsHide: true },
  );
  let appError;
  app.on("error", (error) => {
    appError = error;
  });
  try {
    let appReady = false;
    for (let i = 0; i < 120; i++) {
      if (appError || app.exitCode !== null) break;
      try {
        const r = await fetch(`${origin}/admin/login`);
        if (r.ok) {
          appReady = true;
          break;
        }
      } catch {
        /* waiting for server */
      }
      await new Promise((res) => setTimeout(res, 500));
    }
    if (!appReady) throw new Error("Isolated Next.js server did not start.");
    const protectedPage = await fetch(`${origin}/admin/login`);
    assert.equal(protectedPage.headers.get("x-frame-options"), "DENY");
    assert.equal(
      protectedPage.headers.get("x-content-type-options"),
      "nosniff",
    );
    assert.equal(
      protectedPage.headers.get("referrer-policy"),
      "strict-origin-when-cross-origin",
    );
    assert.match(
      protectedPage.headers.get("content-security-policy") || "",
      /frame-ancestors 'none'/,
    );
    assert.equal(protectedPage.headers.get("x-powered-by"), null);
    const before = await fetch(`${origin}/admin`, { redirect: "manual" });
    assert.ok([307, 308].includes(before.status));
    assert.match(before.headers.get("location") || "", /\/admin\/login/);
    const loginResponse = await fetch(`${origin}/api/admin/login`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        username: env.ADMIN_USERNAME,
        password: env.ADMIN_PASSWORD,
      }),
    });
    assert.equal(loginResponse.status, 200);
    const cookie = loginResponse.headers.get("set-cookie")?.split(";")[0];
    assert.ok(cookie);
    assert.equal(
      (
        await fetch(`${origin}/admin`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await fetch(`${origin}/admin/media`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    const { default: sharp } = await import("sharp");
    const sample = await sharp({
      create: { width: 720, height: 360, channels: 3, background: "#885533" },
    })
      .png()
      .toBuffer();
    const form = new FormData();
    form.set(
      "file",
      new File([sample], "http-test.png", { type: "image/png" }),
    );
    form.set("alt", "تصویر آزمایشی");
    const uploadResponse = await fetch(`${origin}/api/admin/media`, {
      method: "POST",
      headers: { origin, cookie },
      body: form,
    });
    assert.equal(uploadResponse.status, 201);
    const { id } = await uploadResponse.json();
    assert.equal((await fetch(`${origin}/api/media/${id}/thumb`)).status, 404);
    const imageResponse = await fetch(`${origin}/api/media/${id}/thumb`, {
      headers: { cookie },
    });
    assert.equal(imageResponse.status, 200);
    assert.equal(imageResponse.headers.get("content-type"), "image/webp");
    assert.equal(
      Buffer.from(await imageResponse.arrayBuffer())
        .subarray(8, 12)
        .toString(),
      "WEBP",
    );
    assert.equal(
      (
        await fetch(`${origin}/admin/settings`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    assert.match(
      await (await fetch(`${origin}/faq`)).text(),
      /هنوز پرسشی ثبت نشده است/,
    );
    await (await fetch(`${origin}/`)).text();
    assert.equal(
      (
        await fetch(`${origin}/api/admin/media/${id}`, {
          method: "PATCH",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({ isPublic: true }),
        })
      ).status,
      200,
    );
    let settings = await (
      await fetch(`${origin}/api/admin/settings`, { headers: { cookie } })
    ).json();
    settings.home = { title: "عنوان آزمایشی خانه", description: "توضیح خانه" };
    settings.about = {
      title: "درباره آزمایشی",
      description: "متن درباره آزمایشی",
    };
    settings.contact = {
      ...settings.contact,
      title: "ارتباط آزمایشی",
      phone: "۰۲۱۱۲۳۴۵۶۷۸",
      email: "info@example.com",
      address: "نشانی آزمایشی",
      hours: "ساعات آزمایشی",
      mapUrl: "https://maps.example.com/",
      messengers: [
        { label: "پیام آزمایشی", url: "https://example.com/message" },
      ],
    };
    settings.footer = { text: "پانوشت آزمایشی" };
    settings.faqs = [
      {
        question: "پرسش آزمایشی",
        answer: "پاسخ آزمایشی",
        active: true,
        order: 1,
      },
      { question: "پرسش مخفی", answer: "پاسخ مخفی", active: false, order: 0 },
    ];
    settings.logos = [
      {
        name: "همکار آزمایشی",
        image: id,
        active: true,
        permitted: true,
        order: 1,
      },
    ];
    settings.staticSeo.faq = {
      title: "سئوی پرسش",
      description: "توضیح سئو",
      shareImage: id,
    };
    let settingsResponse = await fetch(`${origin}/api/admin/settings`, {
      method: "PUT",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(settings),
    });
    assert.equal(settingsResponse.status, 200);
    settings = await settingsResponse.json();
    const homeContent = await (await fetch(`${origin}/`)).text();
    assert.match(homeContent, /عنوان آزمایشی خانه/);
    assert.match(homeContent, /application\/ld\+json/);
    assert.ok(homeContent.includes(`${origin}/`));
    assert.match(homeContent, /همکار آزمایشی/);
    assert.match(homeContent, /پانوشت آزمایشی/);
    assert.match(homeContent, /tel:02112345678/);
    assert.match(
      await (await fetch(`${origin}/about`)).text(),
      /متن درباره آزمایشی/,
    );
    const contactContent = await (await fetch(`${origin}/contact`)).text();
    assert.match(contactContent, /نشانی آزمایشی/);
    assert.match(contactContent, /https:\/\/maps.example.com/);
    assert.match(contactContent, /پیام آزمایشی/);
    const faqContent = await (await fetch(`${origin}/faq`)).text();
    assert.match(faqContent, /سئوی پرسش/);
    assert.ok(faqContent.includes(`${origin}/faq`));
    assert.ok(faqContent.includes(`${origin}/api/media/${id}/large`));
    assert.match(faqContent, /پاسخ آزمایشی/);
    assert.doesNotMatch(faqContent, /پرسش مخفی/);
    settings.logos[0].active = false;
    settingsResponse = await fetch(`${origin}/api/admin/settings`, {
      method: "PUT",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(settings),
    });
    assert.equal(settingsResponse.status, 200);
    settings = await settingsResponse.json();
    assert.doesNotMatch(
      await (await fetch(`${origin}/`)).text(),
      /همکار آزمایشی/,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/media/${id}`, {
          method: "DELETE",
          headers: { origin, cookie },
        })
      ).status,
      409,
    );
    settings.logos = [];
    settings.staticSeo.faq.shareImage = "";
    assert.equal(
      (
        await fetch(`${origin}/api/admin/settings`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(settings),
        })
      ).status,
      200,
    );
    const mediaList = await fetch(
      `${origin}/api/admin/media?q=http-test&type=image%2Fpng`,
      { headers: { cookie } },
    );
    assert.equal((await mediaList.json()).total, 1);
    assert.equal(
      (
        await fetch(`${origin}/admin/taxonomy`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await fetch(`${origin}/admin/banners`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    const banner = {
      title: "بنر واقعی آزمایشی",
      slug: "banner-test",
      body: "متن بنر آزمایشی",
      image: "",
      link: "/products",
      status: "draft",
      order: 1,
    };
    assert.equal(
      (
        await fetch(`${origin}/api/admin/banners`, {
          method: "POST",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(banner),
        })
      ).status,
      201,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/`)).text(),
      /بنر واقعی آزمایشی/,
    );
    let bannerItem = (
      await (
        await fetch(`${origin}/api/admin/banners`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/banners/${bannerItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...banner,
            status: "published",
            updatedAt: bannerItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    const bannerHome = await (await fetch(`${origin}/`)).text();
    assert.match(bannerHome, /بنر واقعی آزمایشی/);
    assert.match(bannerHome, /متن بنر آزمایشی/);
    assert.match(bannerHome, /تصویرسازی مفهومی/);
    assert.match(bannerHome, /دو نگاه به سطح بسته‌بندی/);
    assert.match(bannerHome, /سطوح مات و متالایز/);
    assert.match(bannerHome, /journey-stage/);

    bannerItem = (
      await (
        await fetch(`${origin}/api/admin/banners`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/banners/${bannerItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...banner,
            title: "بنر به‌روزشده",
            status: "published",
            updatedAt: bannerItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.match(await (await fetch(`${origin}/`)).text(), /بنر به‌روزشده/);
    bannerItem = (
      await (
        await fetch(`${origin}/api/admin/banners`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/banners/${bannerItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...banner,
            status: "inactive",
            updatedAt: bannerItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/`)).text(),
      /بنر به‌روزشده/,
    );
    const content = {
      title: "آزمایشی",
      slug: "test-material",
      kind: "material",
      status: "draft",
      order: 2,
      seo: { title: "", description: "", shareImage: "" },
    };
    const created = await fetch(`${origin}/api/admin/taxonomy`, {
      method: "POST",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(content),
    });
    assert.equal(created.status, 201);
    const contentList = await fetch(`${origin}/api/admin/taxonomy`, {
      headers: { cookie },
    });
    const contentItem = (await contentList.json()).items[0];
    assert.equal(contentItem.effectiveSeo.title, "آزمایشی | نماد ایران");
    assert.equal(
      (
        await fetch(`${origin}/admin/products`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    const product = {
      title: "محصول آزمایشی",
      slug: "sample-product",
      shortDescription: "توضیح محصول",
      description: "متن محصول",
      category: "",
      industries: [],
      packagingTypes: [],
      applications: [],
      materials: [],
      printTechniques: [],
      images: [],
      featuredImage: "",
      badges: [],
      status: "draft",
      order: 1,
      featured: false,
      seo: {
        title: "سئو محصول",
        description: "توضیح سئوی محصول",
        shareImage: "",
      },
    };
    assert.equal(
      (
        await fetch(`${origin}/admin/services`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    const industry = {
      title: "صنعت آزمایشی",
      slug: "sample-industry",
      description: "توضیح صنعت",
      image: "",
      status: "published",
      order: 0,
      seo: { title: "سئوی صنعت", description: "", shareImage: "" },
    };
    assert.equal(
      (
        await fetch(`${origin}/api/admin/catalog/industries`, {
          method: "POST",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(industry),
        })
      ).status,
      201,
    );
    const industryItem = (
      await (
        await fetch(`${origin}/api/admin/catalog/industries`, {
          headers: { cookie },
        })
      ).json()
    ).items[0];
    product.industries = [industryItem.id];
    const service = {
      ...product,
      title: "خدمت آزمایشی",
      slug: "sample-service",
      status: "published",
      stages: ["مرحله آزمایشی"],
      seo: { ...product.seo, title: "سئوی خدمت" },
    };
    assert.equal(
      (
        await fetch(`${origin}/api/admin/services`, {
          method: "POST",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(service),
        })
      ).status,
      201,
    );
    assert.match(
      await (await fetch(`${origin}/services`)).text(),
      /خدمت آزمایشی/,
    );
    const serviceResponse = await fetch(`${origin}/services/sample-service`);
    assert.equal(serviceResponse.status, 200);
    const serviceHtml = await serviceResponse.text();
    assert.match(serviceHtml, /سئوی خدمت/);
    assert.match(serviceHtml, /مرحله آزمایشی/);
    assert.match(
      await (await fetch(`${origin}/inquiry?service=sample-service`)).text(),
      /خدمت آزمایشی/,
    );
    assert.match(
      await (await fetch(`${origin}/industries`)).text(),
      /صنعت آزمایشی/,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products`, {
          method: "POST",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(product),
        })
      ).status,
      201,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/sitemap.xml`)).text(),
      /sample-product/,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product/catalog`)).status,
      404,
    );
    let item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            status: "published",
            catalogColor: "#593821",
            catalogMaterial: "metallic",
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    let sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
    assert.ok(sitemap.includes(`${origin}/products/sample-product`));
    assert.ok(sitemap.includes(`${origin}/services/sample-service`));
    const robots = await (await fetch(`${origin}/robots.txt`)).text();
    assert.ok(robots.includes(`${origin}/sitemap.xml`));
    assert.match(robots, /Disallow: \/admin/);
    item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            slug: "renamed-product",
            status: "published",
            seo: { title: "", description: "", shareImage: "" },
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product`)).status,
      404,
    );
    const renamed = await (
      await fetch(`${origin}/products/renamed-product`)
    ).text();
    assert.match(renamed, /محصول آزمایشی \| نماد ایران/);
    assert.match(renamed, /توضیح محصول/);
    assert.ok(renamed.includes(`${origin}/products/renamed-product`));
    sitemap = await (await fetch(`${origin}/sitemap.xml`)).text();
    assert.ok(sitemap.includes(`${origin}/products/renamed-product`));
    assert.ok(!sitemap.includes(`${origin}/products/sample-product`));
    item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            status: "published",
            catalogColor: "#593821",
            catalogMaterial: "metallic",
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    const productResponse = await fetch(`${origin}/products/sample-product`);
    assert.equal(productResponse.status, 200);
    const productHtml = await productResponse.text();
    assert.match(productHtml, /سئو محصول/);
    assert.ok(productHtml.includes(`${origin}/products/sample-product`));
    assert.match(productHtml, /محصول آزمایشی/);
    assert.match(productHtml, /کاتالوگ دیجیتال/);
    const productCatalogResponse = await fetch(
      `${origin}/products/sample-product/catalog`,
    );
    assert.equal(productCatalogResponse.status, 200);
    const productCatalog = await productCatalogResponse.text();
    assert.match(productCatalog, /محصول آزمایشی/);
    assert.match(productCatalog, /#593821/);
    assert.match(productCatalog, /catalog-metallic/);
    assert.match(productCatalog, /هنوز تصویری برای نمایش ثبت نشده است/);

    const filteredProductPage = await (
      await fetch(`${origin}/products?industry=sample-industry&sort=featured`)
    ).text();
    assert.match(filteredProductPage, /محصول آزمایشی/);
    assert.match(filteredProductPage, /value="sample-industry" selected/);
    const noSuchFilterPage = await (
      await fetch(`${origin}/products?industry=unknown`)
    ).text();
    assert.match(noSuchFilterPage, /فیلتر یا آدرس واردشده معتبر نیست/);
    assert.doesNotMatch(noSuchFilterPage, /محصول آزمایشی/);
    assert.match(
      await (await fetch(`${origin}/products?sort=bad`)).text(),
      /فیلتر یا آدرس واردشده معتبر نیست/,
    );

    const searchProduct = await (
      await fetch(`${origin}/api/search?q=${encodeURIComponent("محصول")}`)
    ).json();
    assert.ok(
      searchProduct.items.some(
        (entry) => entry.slug === "sample-product" && entry.type === "product",
      ),
    );
    assert.match(
      await (
        await fetch(`${origin}/search?q=${encodeURIComponent("محصول")}`)
      ).text(),
      /محصول آزمایشی/,
    );
    assert.equal(
      (
        await (
          await fetch(
            `${origin}/api/search?q=${encodeURIComponent("بی‌نتیجه")}`,
          )
        ).json()
      ).total,
      0,
    );

    assert.match(
      await (await fetch(`${origin}/products`)).text(),
      /محصول آزمایشی/,
    );
    const inquiry = await fetch(`${origin}/inquiry?product=sample-product`);
    assert.equal(inquiry.status, 200);
    assert.match(await inquiry.text(), /محصول آزمایشی/);
    const consultationPage = await fetch(
      `${origin}/consultation?product=sample-product`,
    );
    assert.equal(consultationPage.status, 200);
    assert.match(await consultationPage.text(), /محصول آزمایشی/);
    assert.equal(
      (await fetch(`${origin}/inquiry?product=missing-product`)).status,
      404,
    );
    assert.equal(
      (
        await fetch(`${origin}/admin/messages`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    assert.equal((await fetch(`${origin}/api/admin/messages`)).status, 401);
    const serviceForForm = (
      await (
        await fetch(`${origin}/api/admin/services`, { headers: { cookie } })
      ).json()
    ).items[0];
    const formBase = {
      type: "contact",
      name: "مخاطب آزمایشی",
      contact: "http-test@example.com",
      body: "پیام تستی برای بررسی درخواست",
      productType: "",
      industryName: "",
      product: "",
      service: "",
      sourcePath: "",
      website: "",
    };
    assert.equal(
      (
        await fetch(`${origin}/api/forms`, {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify(formBase),
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/forms`, {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify({
            ...formBase,
            type: "consultation",
            contact: "consult-http@example.com",
            productType: "جعبه",
            industryName: "غذایی",
            product: item.id,
            sourcePath: "/products/sample-product",
          }),
        })
      ).status,
      201,
    );
    const attachmentForm = new FormData();
    attachmentForm.set(
      "payload",
      JSON.stringify({
        ...formBase,
        type: "inquiry",
        contact: "inquiry-http@example.com",
        service: serviceForForm.id,
        sourcePath: "/services/sample-service",
      }),
    );
    attachmentForm.append(
      "files",
      new File([sample], "reference.png", { type: "image/png" }),
    );
    assert.equal(
      (
        await fetch(`${origin}/api/forms`, {
          method: "POST",
          headers: { origin },
          body: attachmentForm,
        })
      ).status,
      201,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/forms`, {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify({
            ...formBase,
            type: "inquiry",
            product: item.id,
            sourcePath: "/products/forged",
          }),
        })
      ).status,
      400,
    );
    const messages = await (
      await fetch(`${origin}/api/admin/messages`, { headers: { cookie } })
    ).json();
    assert.equal(messages.total, 3);
    const inquiryMessage = messages.items.find(
      (message) => message.type === "inquiry",
    );
    const inquiryDetail = await (
      await fetch(`${origin}/api/admin/messages/${inquiryMessage.id}`, {
        headers: { cookie },
      })
    ).json();
    assert.equal(inquiryDetail.attachments.length, 1);
    const attachmentUrl = `${origin}/api/admin/messages/${inquiryMessage.id}/attachments/${inquiryDetail.attachments[0].id}`;
    assert.equal((await fetch(attachmentUrl)).status, 401);
    const attachmentResponse = await fetch(attachmentUrl, {
      headers: { cookie },
    });
    assert.equal(attachmentResponse.status, 200);
    assert.equal(attachmentResponse.headers.get("content-type"), "image/webp");
    assert.match(
      attachmentResponse.headers.get("content-security-policy") || "",
      /sandbox/,
    );
    assert.match(
      attachmentResponse.headers.get("content-disposition") || "",
      /^attachment;/,
    );
    assert.equal(
      attachmentResponse.headers.get("cache-control"),
      "private, no-store",
    );
    assert.equal(
      Buffer.from(await attachmentResponse.arrayBuffer())
        .subarray(8, 12)
        .toString(),
      "WEBP",
    );
    const consultationMessage = messages.items.find(
      (message) => message.type === "consultation",
    );
    const messageDetail = await (
      await fetch(`${origin}/api/admin/messages/${consultationMessage.id}`, {
        headers: { cookie },
      })
    ).json();
    assert.equal(messageDetail.industryName, "غذایی");
    assert.equal(messageDetail.productTitle, "محصول آزمایشی");
    let notificationState = messageDetail.sms.state;
    for (
      let attempt = 0;
      attempt < 30 && notificationState !== "sent";
      attempt++
    ) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      notificationState = (
        await (
          await fetch(
            `${origin}/api/admin/messages/${consultationMessage.id}`,
            { headers: { cookie } },
          )
        ).json()
      ).sms.state;
    }
    assert.equal(notificationState, "sent");
    assert.equal(
      (
        await fetch(
          `${origin}/api/admin/messages/${consultationMessage.id}/sms`,
          { method: "POST", headers: { origin, cookie } },
        )
      ).status,
      200,
    );
    assert.equal(
      (
        await (
          await fetch(
            `${origin}/api/admin/messages/${consultationMessage.id}`,
            { headers: { cookie } },
          )
        ).json()
      ).sms.attempts,
      1,
    );

    assert.equal(
      (
        await fetch(`${origin}/api/admin/messages/${consultationMessage.id}`, {
          method: "PATCH",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            status: "in_progress",
            updatedAt: messageDetail.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await (
          await fetch(`${origin}/api/admin/messages?status=in_progress`, {
            headers: { cookie },
          })
        ).json()
      ).total,
      1,
    );
    item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            status: "inactive",
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/sitemap.xml`)).text(),
      /sample-product/,
    );
    item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            status: "published",
            title: "محصول ویرایش‌شده",
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    const updatedProduct = await fetch(`${origin}/products/sample-product`);
    assert.equal(updatedProduct.status, 200);
    assert.match(await updatedProduct.text(), /محصول ویرایش‌شده/);
    assert.ok(
      (
        await (
          await fetch(`${origin}/api/search?q=${encodeURIComponent("ویرایش")}`)
        ).json()
      ).items.some((entry) => entry.slug === "sample-product"),
    );

    assert.equal(
      (
        await fetch(`${origin}/admin/portfolio`, {
          headers: { cookie },
          redirect: "manual",
        })
      ).status,
      200,
    );
    const portfolio = {
      ...product,
      title: "پروژه آزمایشی",
      slug: "sample-project",
      problem: "چالش پروژه",
      solution: "",
      result: "",
      services: [],
      featured: true,
      status: "draft",
    };
    assert.equal(
      (
        await fetch(`${origin}/api/admin/portfolio`, {
          method: "POST",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify(portfolio),
        })
      ).status,
      201,
    );
    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project`)).status,
      404,
    );
    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project/catalog`)).status,
      404,
    );
    let project = (
      await (
        await fetch(`${origin}/api/admin/portfolio`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/portfolio/${project.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...portfolio,
            status: "published",
            catalogColor: "#814a25",
            catalogMaterial: "matte",
            updatedAt: project.updatedAt,
          }),
        })
      ).status,
      200,
    );
    const projectResponse = await fetch(`${origin}/portfolio/sample-project`);
    assert.equal(projectResponse.status, 200);
    const projectHtml = await projectResponse.text();
    assert.match(projectHtml, /چالش پروژه/);
    assert.match(projectHtml, /کاتالوگ دیجیتال/);
    const portfolioCatalog = await (
      await fetch(`${origin}/portfolio/sample-project/catalog`)
    ).text();
    assert.match(portfolioCatalog, /پروژه آزمایشی/);
    assert.match(portfolioCatalog, /#814a25/);

    const featuredHome = await (await fetch(`${origin}/`)).text();
    assert.match(featuredHome, /گالری بسته‌بندی/);
    assert.match(featuredHome, /نمونه‌کار منتخب/);
    assert.match(featuredHome, /پروژه آزمایشی/);

    const filteredProjects = await (
      await fetch(`${origin}/portfolio?industry=sample-industry&sort=newest`)
    ).text();
    assert.match(filteredProjects, /پروژه آزمایشی/);
    assert.match(filteredProjects, /value="sample-industry" selected/);

    assert.match(projectHtml, /محصول ویرایش‌شده/);
    assert.match(projectHtml, /خدمت آزمایشی/);
    assert.match(
      await (await fetch(`${origin}/products/sample-product`)).text(),
      /پروژه آزمایشی/,
    );
    assert.match(
      await (await fetch(`${origin}/services/sample-service`)).text(),
      /پروژه آزمایشی/,
    );
    const journey = await (
      await fetch(`${origin}/industries/sample-industry`)
    ).text();
    assert.match(journey, /سئوی صنعت/);
    assert.match(journey, /محصول ویرایش‌شده/);
    assert.match(journey, /پروژه آزمایشی/);
    assert.match(journey, /خدمت آزمایشی/);
    let serviceItem = (
      await (
        await fetch(`${origin}/api/admin/services`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/services/${serviceItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...service,
            title: "خدمت ویرایش‌شده",
            slug: "renamed-service",
            seo: { ...service.seo, title: "سئوی جدید" },
            updatedAt: serviceItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/services/sample-service`)).status,
      404,
    );
    assert.match(
      await (await fetch(`${origin}/services/renamed-service`)).text(),
      /سئوی جدید/,
    );
    assert.match(
      await (await fetch(`${origin}/industries/sample-industry`)).text(),
      /خدمت ویرایش‌شده/,
    );
    assert.match(
      await (await fetch(`${origin}/portfolio/sample-project`)).text(),
      /خدمت ویرایش‌شده/,
    );
    serviceItem = (
      await (
        await fetch(`${origin}/api/admin/services`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/services/${serviceItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...service,
            title: "خدمت ویرایش‌شده",
            slug: "renamed-service",
            industries: [],
            updatedAt: serviceItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/portfolio/sample-project`)).text(),
      /خدمت ویرایش‌شده/,
    );
    serviceItem = (
      await (
        await fetch(`${origin}/api/admin/services`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/services/${serviceItem.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...service,
            slug: "renamed-service",
            status: "inactive",
            updatedAt: serviceItem.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/services/renamed-service`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/industries/sample-industry`)).text(),
      /خدمت ویرایش‌شده/,
    );
    assert.doesNotMatch(projectHtml, /راهکار ارائه‌شده/);
    assert.match(
      await (await fetch(`${origin}/portfolio`)).text(),
      /پروژه آزمایشی/,
    );
    assert.match(await (await fetch(`${origin}/`)).text(), /پروژه آزمایشی/);
    project = (
      await (
        await fetch(`${origin}/api/admin/portfolio`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/portfolio/${project.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...portfolio,
            status: "inactive",
            updatedAt: project.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project`)).status,
      404,
    );
    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project/catalog`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/`)).text(),
      /پروژه آزمایشی/,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/products/sample-product`)).text(),
      /پروژه آزمایشی/,
    );
    project = (
      await (
        await fetch(`${origin}/api/admin/portfolio`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/portfolio/${project.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...portfolio,
            title: "پروژه ویرایش‌شده",
            status: "published",
            updatedAt: project.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.match(await (await fetch(`${origin}/`)).text(), /پروژه ویرایش‌شده/);
    const category = {
      title: "جعبه آزمایشی",
      slug: "sample-box",
      description: "توضیح آزمایشی",
      status: "published",
      order: 0,
      image: "",
      motionVariant: "cylinder",
      seo: { title: "سئو نمونه", description: "توضیح سئو", shareImage: "" },
    };
    const categoryResponse = await fetch(
      `${origin}/api/admin/catalog/categories`,
      {
        method: "POST",
        headers: { origin, cookie, "content-type": "application/json" },
        body: JSON.stringify(category),
      },
    );
    assert.equal(categoryResponse.status, 201);
    const categoryPage = await fetch(`${origin}/categories/sample-box`);
    assert.equal(categoryPage.status, 200);
    const categoryHtml = await categoryPage.text();
    assert.match(categoryHtml, /سئو نمونه/);
    assert.match(categoryHtml, /توضیح سئو/);
    assert.match(categoryHtml, /جعبه آزمایشی/);
    assert.match(categoryHtml, /category-arrival-cylinder/);

    const categoriesHtml = await (await fetch(`${origin}/categories`)).text();
    assert.match(categoriesHtml, /جعبه آزمایشی/);
    assert.match(categoriesHtml, /category-motion-cylinder/);
    assert.match(categoriesHtml, /href="\/categories\/sample-box"/);

    const categoryList = await fetch(`${origin}/api/admin/catalog/categories`, {
      headers: { cookie },
    });
    const categoryRecord = (await categoryList.json()).items[0];
    project = (
      await (
        await fetch(`${origin}/api/admin/portfolio`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/portfolio/${project.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...portfolio,
            title: "پروژه ویرایش‌شده",
            status: "published",
            category: categoryRecord.id,
            updatedAt: project.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project`)).status,
      200,
    );
    item = (
      await (
        await fetch(`${origin}/api/admin/products`, { headers: { cookie } })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/products/${item.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...product,
            status: "published",
            title: "محصول ویرایش‌شده",
            category: categoryRecord.id,
            updatedAt: item.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product`)).status,
      200,
    );
    const categoryJourneyHtml = await (
      await fetch(`${origin}/categories/sample-box`)
    ).text();
    assert.match(categoryJourneyHtml, /محصول ویرایش‌شده/);
    assert.match(categoryJourneyHtml, /پروژه ویرایش‌شده/);
    const changed = await fetch(
      `${origin}/api/admin/catalog/categories/${categoryRecord.id}`,
      {
        method: "PUT",
        headers: { origin, cookie, "content-type": "application/json" },
        body: JSON.stringify({
          ...category,
          slug: "renamed-box",
          updatedAt: categoryRecord.updatedAt,
        }),
      },
    );
    assert.equal(changed.status, 200);
    assert.equal((await fetch(`${origin}/categories/sample-box`)).status, 404);
    assert.equal((await fetch(`${origin}/categories/renamed-box`)).status, 200);
    const refreshed = (
      await (
        await fetch(`${origin}/api/admin/catalog/categories`, {
          headers: { cookie },
        })
      ).json()
    ).items[0];
    assert.equal(
      (
        await fetch(`${origin}/api/admin/catalog/categories/${refreshed.id}`, {
          method: "PUT",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({
            ...category,
            slug: "renamed-box",
            status: "inactive",
            updatedAt: refreshed.updatedAt,
          }),
        })
      ).status,
      200,
    );
    assert.equal((await fetch(`${origin}/categories/renamed-box`)).status, 404);
    assert.ok(
      !(
        await (
          await fetch(`${origin}/api/search?q=${encodeURIComponent("ویرایش")}`)
        ).json()
      ).items.some((entry) => entry.slug === "sample-product"),
    );

    assert.equal(
      (await fetch(`${origin}/portfolio/sample-project`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/`)).text(),
      /پروژه ویرایش‌شده/,
    );
    assert.equal(
      (await fetch(`${origin}/products/sample-product`)).status,
      404,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/sitemap.xml`)).text(),
      /sample-product|renamed-box/,
    );
    assert.doesNotMatch(
      await (await fetch(`${origin}/products`)).text(),
      /محصول ویرایش‌شده/,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/taxonomy/${contentItem.id}`, {
          method: "DELETE",
          headers: { origin, cookie, "content-type": "application/json" },
          body: JSON.stringify({ updatedAt: contentItem.updatedAt }),
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/media/${id}`, {
          method: "DELETE",
          headers: { origin, cookie },
        })
      ).status,
      200,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/logout`, {
          method: "POST",
          headers: { origin: "https://evil.example", cookie },
        })
      ).status,
      403,
    );
    assert.equal(
      (
        await fetch(`${origin}/api/admin/logout`, {
          method: "POST",
          headers: { origin, cookie },
        })
      ).status,
      200,
    );
    assert.equal(
      (await fetch(`${origin}/api/admin/me`, { headers: { cookie } })).status,
      401,
    );
    console.log(
      "HTTP admin, media, category, product lifecycle, cache invalidation and logout checks passed.",
    );
  } finally {
    if (app.exitCode === null && !appError) {
      if (process.platform === "win32") {
        await new Promise((res) => {
          const stop = spawn(
            "taskkill",
            ["/PID", String(app.pid), "/T", "/F"],
            { stdio: "ignore", windowsHide: true },
          );
          stop.once("exit", res);
          stop.once("error", res);
        });
      } else {
        app.kill();
      }
    }
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (mongod.exitCode === null && !launchError) {
    const closed = new Promise((res) => mongod.once("exit", res));
    mongod.kill();
    await closed;
  }
  // dir is a fresh, exact mkdtemp result under the OS temp directory.
  if (resolve(dir).startsWith(join(root, "namad-mongo-test-")))
    await rm(dir, { recursive: true, force: true });
}
