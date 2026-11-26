import { execFileSync } from "node:child_process";
import ffmpeg from "ffmpeg-static";
import { expect, test } from "@playwright/test";

test("public and admin routes render at narrow and desktop sizes", async ({
  page,
}) => {
  test.setTimeout(240000);
  const publicPaths = [
    "/",
    "/categories",
    "/categories/demo-boxes",
    "/products",
    "/products/demo-product",
    "/products/demo-product/catalog",
    "/portfolio",
    "/portfolio/demo-project",
    "/portfolio/demo-project/catalog",
    "/services",
    "/services/demo-service",
    "/industries",
    "/industries/demo-industry",
    "/about",
    "/contact",
    "/faq",
    "/consultation",
    "/inquiry",
    "/search?q=محصول",
  ];
  const adminPaths = [
    "/admin",
    "/admin/media",
    "/admin/catalog/categories",
    "/admin/catalog/industries",
    "/admin/taxonomy",
    "/admin/products",
    "/admin/services",
    "/admin/portfolio",
    "/admin/messages",
    "/admin/banners",
    "/admin/settings",
  ];
  await page.goto("/admin/login");
  await page.getByLabel("نام کاربری").fill(process.env.ADMIN_USERNAME);
  await page.locator('input[name="password"]').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 90000 });
  for (const viewport of [
    { width: 320, height: 700 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    for (const path of [...publicPaths, ...adminPaths]) {
      const response = await page.goto(path);
      expect(response.status(), `${path} status`).toBe(200);
      await expect(
        page.getByRole("heading", { level: 1 }).first(),
        `${path} heading`,
      ).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: innerWidth,
        content: document.documentElement.scrollWidth,
        dir: document.documentElement.dir,
      }));
      expect(dimensions.dir, `${path} direction`).toBe("rtl");
      expect(
        dimensions.content,
        `${path} at ${viewport.width}px`,
      ).toBeLessThanOrEqual(dimensions.viewport);
    }
  }
  await page.goto("/admin/catalog/categories");
  const category = page
    .locator(".glass-card")
    .filter({ has: page.getByRole("heading", { name: "جعبه نمایشی" }) });
  await category.getByRole("button", { name: "ویرایش" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("combobox", { name: "فرم نمایشی دسته‌بندی" }).click();
  await page.getByRole("option", { name: "استوانه" }).click();
  await dialog.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("تغییرات ذخیره شد.")).toBeVisible();
  await page.goto("/categories/demo-boxes");
  await expect(page.locator(".category-arrival-cylinder")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "محصولات این دسته" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /محصول نمایشی/ })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /نمونه‌کار نمایشی/ }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".journey-fallback")).toBeVisible();
  expect(
    await page.locator(".journey-fallback").getAttribute("class"),
  ).not.toContain("is-ready");
  expect((await page.goto("/products/does-not-exist"))?.status()).toBe(404);
  await expect(page.getByRole("link", { name: /سبد خرید|پرداخت/ })).toHaveCount(
    0,
  );
});

test("home copy and video can be managed and published", async ({ page }) => {
  test.setTimeout(300000);
  await page.goto("/admin/login");
  await page.getByLabel("نام کاربری").fill(process.env.ADMIN_USERNAME);
  await page.locator('input[name="password"]').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 90000 });
  await page.goto("/admin/settings");
  await page
    .getByLabel("عنوان داستان", { exact: true })
    .fill("روایت آزمایشی تازه");
  await page.getByText("متن‌های ثابت صفحات و رابط عمومی").click();
  await page
    .getByLabel("داستان نماد ایران", { exact: true })
    .fill("درباره ما؛ متن ویرایش‌شده");
  await page.getByRole("combobox", { name: "بخش سایت" }).click();
  await page.getByRole("option", { name: "سربرگ و پابرگ" }).click();
  await page
    .getByLabel("رفتن به محتوای اصلی", { exact: true })
    .fill("پرش به متن صفحه");
  await page.getByRole("button", { name: "ذخیره تنظیمات" }).click();
  await expect(page.getByText("تنظیمات ذخیره شد.")).toBeVisible();
  await page.goto("/about");
  await expect(page.getByText("درباره ما؛ متن ویرایش‌شده")).toBeVisible();
  await expect(page.getByRole("link", { name: "پرش به متن صفحه" })).toHaveCount(
    1,
  );
  await page.goto("/admin/settings");
  const source = execFileSync(ffmpeg, [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:s=320x240:d=1",
    "-c:v",
    "libx264",
    "-movflags",
    "frag_keyframe+empty_moov",
    "-f",
    "mp4",
    "pipe:1",
  ]);
  await page
    .locator('input[type="file"][accept="video/mp4,video/webm"]')
    .setInputFiles({ name: "demo.mp4", mimeType: "video/mp4", buffer: source });
  await page.getByRole("button", { name: "بارگذاری و پردازش" }).click();
  await expect(
    page.getByText("ویدئو پردازش و به صورت خصوصی ذخیره شد."),
  ).toBeVisible();
  await page.getByRole("button", { name: "انتشار در صفحه اصلی" }).click();
  await expect(page.getByText("وضعیت ویدئو تغییر کرد.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByText("روایت آزمایشی تازه")).toBeVisible();
  await expect(page.locator('video[src="/api/home-video"]')).toBeVisible();
  expect(
    (
      await page.request.get("/api/home-video", {
        headers: { range: "bytes=0-15" },
      })
    ).status(),
  ).toBe(206);
});
