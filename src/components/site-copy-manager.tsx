"use client";
import { useMemo, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import { RichTextField } from "./rich-text-editor";
import registry from "@/lib/content/site-copy-registry.json";
import type { SiteCopy } from "@/lib/content/site-copy";
const groupLabel = (path: string) => {
  if (path.includes("components/")) {
    const names: Record<string, string> = {
      "inbound-form.tsx": "فرم‌های ارتباطی",
      "search-box.tsx": "جست‌وجو",
      "listing-filters.tsx": "فیلترها",
      "digital-catalog.tsx": "کاتالوگ دیجیتال",
      "product-gallery.tsx": "گالری تصاویر",
      "persian-unboxing.tsx": "انیمیشن و پایان صفحه اصلی",
      "shells-client.tsx": "سربرگ و پابرگ",
      "related-section.tsx": "محتوای مرتبط",
      "showcase.tsx": "صفحه نمایشی رابط",
      "ui.tsx": "حالت بارگذاری",
    };
    return names[path.split("/").pop() || ""] || path;
  }
  if (path === "src/app/not-found.tsx") return "صفحه پیدا نشد";
  if (path === "src/app/error.tsx") return "صفحه خطا";
  if (path === "src/app/(public)/page.tsx") return "صفحه اصلی";
  const names: Record<string, string> = {
    about: "درباره ما",
    categories: "دسته‌بندی‌ها",
    consultation: "مشاوره",
    contact: "تماس با ما",
    faq: "پرسش‌های متداول",
    industries: "صنایع",
    inquiry: "استعلام",
    portfolio: "نمونه‌کارها",
    products: "محصولات",
    search: "جست‌وجو",
    services: "خدمات",
  };
  const section = path.split("/")[3];
  return `${names[section] || section} ${path.includes("[slug]") ? "· جزئیات" : "· فهرست"}`;
};
export function SiteCopyManager({
  value,
  onChange,
}: {
  value: SiteCopy;
  onChange: (value: SiteCopy) => void;
}) {
  const entries = useMemo(() => Object.entries(registry), []);
  const groups = useMemo(
    () => [...new Set(entries.map(([, item]) => item.group))],
    [entries],
  );
  const [group, setGroup] = useState(groups[0] || "");
  const [query, setQuery] = useState("");
  const filtered = entries.filter(
    ([, item]) =>
      item.group === group &&
      (!query.trim() || item.default.includes(query.trim())),
  );
  return (
    <Accordion disableGutters>
      <AccordionSummary expandIcon={<span aria-hidden="true">⌄</span>}>
        <Typography component="h2" variant="h6">
          متن‌های ثابت صفحات و رابط عمومی
        </Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            صفحه یا بخش را انتخاب کنید. متن پیش‌فرض در هر فیلد نشان داده شده؛
            برای بازگشت به آن، مقدار سفارشی را پاک کنید. عبارت‌های داخل آکولاد
            مانند {"{current}"} و {"{total}"} جایگزین اطلاعات پویا می‌شوند؛ آنها
            را حفظ کنید.
          </Typography>
          <TextField
            select
            label="بخش سایت"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
          >
            {groups.map((item) => (
              <MenuItem key={item} value={item}>
                {groupLabel(item)}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            label="جست‌وجو در متن پیش‌فرض"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {filtered.map(([key, item]) => {
            const Field = [
              "d92865ab817373b0",
              "6c53dd0564ebc164",
              "6e3ba0c70284316b",
              "1b89ebae18dc46e3",
              "790e34c52cb80603",
            ].includes(key)
              ? RichTextField
              : TextField;
            return (
              <Field
                key={key}
                label={
                  item.default.length > 65
                    ? `${item.default.slice(0, 65)}…`
                    : item.default
                }
                helperText={`متن پیش‌فرض: ${item.default}`}
                multiline={item.default.length > 80}
                value={value[key] || ""}
                onChange={(e) => {
                  const next = { ...value };
                  if (e.target.value) next[key] = e.target.value;
                  else delete next[key];
                  onChange(next);
                }}
                slotProps={{ htmlInput: { maxLength: 1000 } }}
              />
            );
          })}
          {!filtered.length && (
            <Typography>
              متنی با این عبارت در بخش انتخاب‌شده پیدا نشد.
            </Typography>
          )}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
