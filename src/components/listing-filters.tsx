"use client";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import {
  allowedFields,
  type ListingQuery,
  type ListingType,
} from "@/lib/content/listing-query";
import type { FilterChoices } from "@/lib/content/listing";
export function ListingFilters({
  type,
  query,
  choices,
}: {
  type: ListingType;
  query: ListingQuery;
  choices: FilterChoices;
}) {
  const editableCopy = usePublicCopy();
  const fieldLabels = {
    industry: siteText(editableCopy, "cdebaf83a7230268", "صنعت"),
    packaging: siteText(editableCopy, "105e7f34648e52a3", "نوع بسته‌بندی"),
    application: siteText(editableCopy, "22cd455abf40b372", "کاربرد"),
    material: siteText(editableCopy, "562d61befe5f0c00", "جنس"),
    technique: siteText(editableCopy, "3d455aa78bfcf338", "تکنیک چاپ"),
  } as const;
  const key = JSON.stringify([type, query.sort, query.filters]);
  return (
    <form
      key={key}
      action={`/${type}`}
      method="get"
      className="listing-filters"
      aria-label={siteText(
        editableCopy,
        "4d8a97d5bb0e3ef5",
        "فیلتر و مرتب‌سازی",
      )}
    >
      <div className="listing-filter-grid">
        {allowedFields[type].map((field) =>
          choices[field]?.length ? (
            <label key={field}>
              {fieldLabels[field]}
              <select name={field} defaultValue={query.filters[field] || ""}>
                <option value="">
                  {siteText(editableCopy, "f36affc1ae79d786", "همه موارد")}
                </option>
                {choices[field]?.map((item) => (
                  <option key={item.slug} value={item.slug}>
                    {item.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null,
        )}
        <label>
          {siteText(editableCopy, "6bd5bc94f447c7b4", "مرتب‌سازی")}{" "}
          <select name="sort" defaultValue={query.sort}>
            <option value="order">
              {siteText(editableCopy, "4341aa9af08fef62", "ترتیب پیشنهادی")}
            </option>
            <option value="newest">
              {siteText(editableCopy, "e54ecd969bddea28", "جدیدترین")}
            </option>
            <option value="featured">
              {siteText(editableCopy, "430d000e68e43e64", "منتخب‌ها ابتدا")}
            </option>
          </select>
        </label>
      </div>
      <div className="listing-filter-actions">
        <button type="submit">
          {siteText(editableCopy, "eef5d6a4c2b597f7", "اعمال فیلتر")}
        </button>
        <a href={`/${type}`}>
          {siteText(editableCopy, "30497259c6035fb7", "پاک‌کردن فیلترها")}
        </a>
      </div>
    </form>
  );
}
