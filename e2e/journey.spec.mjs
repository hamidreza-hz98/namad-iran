import { test, expect } from "@playwright/test";
import sharp from "sharp";

test("catalog, public forms, admin media, content and inbox work together", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "نمایش آزمایشی نماد ایران" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.goto(
    "/products?industry=demo-industry&material=demo-board&sort=featured",
  );
  await expect(page.getByRole("link", { name: /محصول نمایشی/ })).toBeVisible();
  await expect(
    page.getByRole("combobox", { name: "صنعت", exact: true }),
  ).toHaveValue("demo-industry");
  const shareUrl = page.url();
  await page.goto("/");
  await page.goto(shareUrl);
  await expect(
    page.getByRole("combobox", { name: "جنس", exact: true }),
  ).toHaveValue("demo-board");
  await page.goto("/search?q=محصول");
  await expect(page.getByRole("link", { name: /محصول نمایشی/ })).toBeVisible();
  await page.goto("/products/demo-product");
  await page.getByRole("button", { name: "کاتالوگ دیجیتال" }).click();
  const catalog = page.getByRole("dialog", { name: /کاتالوگ دیجیتال/ });
  await expect(
    catalog.getByRole("heading", { name: "محصول نمایشی" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(catalog).toBeHidden();
  await page.getByRole("button", { name: "بزرگ‌نمایی تصویر" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "بزرگ‌نمایی تصاویر" })
      .getByAltText("تصویرسازی نمایشی بسته‌بندی"),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.goto("/portfolio/demo-project");
  await page.getByRole("button", { name: "کاتالوگ دیجیتال" }).click();
  await expect(
    page
      .getByRole("dialog", { name: /کاتالوگ دیجیتال/ })
      .getByText("نمونه‌کار نمایشی"),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  const png = await sharp({
    create: { width: 64, height: 64, channels: 3, background: "#638f83" },
  })
    .png()
    .toBuffer();
  for (const [path, name, email, description] of [
    ["/contact", "مخاطب تست تماس", "contact@example.test", "پیام شما"],
    [
      "/consultation?product=demo-product",
      "مخاطب تست مشاوره",
      "consult@example.test",
      "شرح نیاز یا پروژه",
    ],
    [
      "/inquiry?product=demo-product",
      "مخاطب تست استعلام",
      "inquiry@example.test",
      "شرح نیاز یا پروژه",
    ],
  ]) {
    await page.goto(path);
    if (path.includes("?product=")) {
      await expect(
        page.getByRole("combobox", { name: "محصول یا خدمت مرتبط (اختیاری)" }),
      ).toContainText("محصول نمایشی");
    }
    await page.getByLabel("نام و نام خانوادگی").fill(name);
    await page.getByLabel("شماره تلفن یا ایمیل").fill(email);
    await page
      .getByLabel(description)
      .fill("متن درخواست آزمایشی برای بررسی عملکرد.");
    if (path.startsWith("/consultation")) {
      await page.getByLabel("نوع محصول یا بسته‌بندی").fill("جعبه نمایشی");
      await page
        .getByRole("combobox", { name: "صنعت", exact: true })
        .fill("صنعت نمایشی");
    }
    if (path.startsWith("/inquiry"))
      await page.locator('input[type="file"]').setInputFiles({
        name: "reference.png",
        mimeType: "image/png",
        buffer: png,
      });
    await page.locator('form.inbound-form button[type="submit"]').click();
    await expect(
      page.getByRole("status").filter({ hasText: "درخواست شما ثبت شد" }),
    ).toBeVisible();
  }

  await page.goto("/admin/login");
  await page.getByLabel("نام کاربری").fill(process.env.ADMIN_USERNAME);
  await page.locator('input[name="password"]').fill(process.env.ADMIN_PASSWORD);
  await page.getByRole("button", { name: "ورود به پنل" }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 90000 });
  await page.goto("/admin/media");
  await page.getByLabel("انتخاب تصویر").setInputFiles({
    name: "browser-demo.png",
    mimeType: "image/png",
    buffer: png,
  });
  await page
    .getByLabel("متن جایگزین", { exact: true })
    .fill("تصویر بارگذاری آزمایشی");
  await page.getByRole("button", { name: "بارگذاری تصویر" }).click();
  await expect(
    page.getByText("تصویر ذخیره شد و به‌صورت خصوصی در دسترس است."),
  ).toBeVisible();
  const library = await (
    await page.request.get("/api/admin/media?q=browser-demo")
  ).json();
  expect(library.items).toHaveLength(1);
  const imageResponse = await page.request.get(
    `/api/media/${library.items[0].id}/large`,
  );
  expect(imageResponse.headers()["content-type"]).toContain("image/webp");
  expect((await imageResponse.body()).subarray(8, 12).toString()).toBe("WEBP");

  await page.goto("/admin/products");
  await page.getByRole("button", { name: "افزودن محصول" }).click();
  let dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "عنوان", exact: true })
    .fill("محصول مرورگر آزمایشی");
  await dialog.getByLabel("نشانی یکتا").fill("browser-product");
  await dialog.getByLabel("توضیح کوتاه").fill("توضیح آزمایشی");
  await dialog.getByRole("combobox", { name: "وضعیت" }).click();
  await page.getByRole("option", { name: "منتشرشده" }).click();
  await dialog.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("محصول ذخیره شد.")).toBeVisible();
  await page.goto("/products/browser-product");
  await expect(
    page.getByRole("heading", { name: "محصول مرورگر آزمایشی" }),
  ).toBeVisible();
  await page.goto("/admin/products");
  let card = page.locator(".glass-card").filter({
    has: page.getByRole("heading", { name: "محصول مرورگر آزمایشی" }),
  });
  await card.getByRole("button", { name: "ویرایش" }).click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByRole("textbox", { name: "عنوان", exact: true })
    .fill("محصول مرورگر ویرایش‌شده");
  await dialog.getByRole("button", { name: "ذخیره" }).click();
  await expect(page.getByText("محصول ذخیره شد.")).toBeVisible();
  await page.goto("/products/browser-product");
  await expect(
    page.getByRole("heading", { name: "محصول مرورگر ویرایش‌شده" }),
  ).toBeVisible();
  await page.goto("/admin/products");
  card = page.locator(".glass-card").filter({
    has: page.getByRole("heading", { name: "محصول مرورگر ویرایش‌شده" }),
  });
  await card.getByRole("button", { name: "حذف" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "حذف", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "محصول مرورگر ویرایش‌شده" }),
  ).toHaveCount(0);
  expect((await page.request.get("/products/browser-product")).status()).toBe(
    404,
  );

  await page.goto("/admin/messages");
  const messages = await (await page.request.get("/api/admin/messages")).json();
  const inquiryMessage = messages.items.find(
    (item) => item.name === "مخاطب تست استعلام",
  );
  expect(inquiryMessage).toBeTruthy();
  await expect
    .poll(
      async () => {
        const response = await page.request.get(
          `/api/admin/messages/${inquiryMessage.id}`,
        );
        return (await response.json()).sms.state;
      },
      { timeout: 15000 },
    )
    .toBe("sent");
  const inquiryCard = page
    .locator(".glass-card")
    .filter({ has: page.getByRole("heading", { name: "مخاطب تست استعلام" }) });
  await inquiryCard.getByRole("button", { name: "مشاهده جزئیات" }).click();
  dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/حالت آزمایشی محلی/)).toBeVisible();
  const href = await dialog
    .getByRole("link", { name: /دریافت reference\.webp/ })
    .getAttribute("href");
  expect((await page.request.get(href)).status()).toBe(200);
  const anonymous = await context.browser().newContext();
  expect(
    (
      await anonymous.request.get(
        new URL(href, process.env.E2E_ORIGIN).toString(),
      )
    ).status(),
  ).toBe(401);
  await anonymous.close();
  await dialog.getByRole("combobox", { name: "وضعیت پیگیری" }).click();
  await page.getByRole("option", { name: "در حال پیگیری" }).click();
  await dialog.getByRole("button", { name: "ذخیره وضعیت" }).click();
  await expect(page.getByText("وضعیت پیام ذخیره شد.")).toBeVisible();
});
