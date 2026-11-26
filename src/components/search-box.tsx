"use client";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "@/components/public-copy-provider";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Box } from "@mui/material";
import { searchTerms } from "@/lib/content/search-normalize";
type Item = {
  id: string;
  title: string;
  slug: string;
  image?: string;
  type: "category" | "product" | "project" | "service";
};
const paths = {
  category: "categories",
  product: "products",
  project: "portfolio",
  service: "services",
} as const;

export function SearchBox() {
  const editableCopy = usePublicCopy();
  const labels = {
    category: siteText(editableCopy, "b96f4d168cdc9fa4", "دسته‌بندی"),
    product: siteText(editableCopy, "22866591d7bd9fe3", "محصول"),
    project: siteText(editableCopy, "af1848447abd03c2", "نمونه‌کار"),
    service: siteText(editableCopy, "56b1f90ff3753d3e", "خدمت"),
  } as const;
  const router = useRouter(),
    uid = useId();
  const [query, setQuery] = useState(""),
    [items, setItems] = useState<Item[]>([]),
    [index, setIndex] = useState(-1),
    [open, setOpen] = useState(false),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const sequence = useRef(0);
  useEffect(() => {
    const current = ++sequence.current;
    const controller = new AbortController();
    if (!open || !searchTerms(query).length) return () => controller.abort();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/search?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        const data = await response.json();
        if (!response.ok)
          throw new Error(
            siteText(
              editableCopy,
              "25a3c79f09f13e04",
              "جست‌وجو موقتاً در دسترس نیست.",
            ),
          );
        if (current === sequence.current && !controller.signal.aborted) {
          setItems(data.items);
          setError("");
          setLoading(false);
        }
      } catch {
        if (current === sequence.current && !controller.signal.aborted) {
          setError(
            siteText(
              editableCopy,
              "887fa88ca1dcbd55",
              "دریافت پیشنهادها ممکن نشد.",
            ),
          );
          setItems([]);
          setLoading(false);
        }
      }
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, editableCopy]);
  function update(value: string) {
    sequence.current++;
    setQuery(value);
    setItems([]);
    setIndex(-1);
    setError("");
    setLoading(false);
    setOpen(true);
  }
  function navigate(item?: Item) {
    setOpen(false);
    setIndex(-1);
    if (item)
      router.push(`/${paths[item.type]}/${encodeURIComponent(item.slug)}`);
    else if (searchTerms(query).length)
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }
  return (
    <form
      className="search-box"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        navigate(index >= 0 ? items[index] : undefined);
      }}
    >
      <label className="sr-only" htmlFor={`${uid}-input`}>
        {siteText(editableCopy, "71e569b2620f2657", "جست‌وجوی سایت")}{" "}
      </label>
      <input
        id={`${uid}-input`}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && searchTerms(query).length > 0}
        aria-controls={
          open && searchTerms(query).length > 0 ? `${uid}-list` : undefined
        }
        aria-activedescendant={
          open && index >= 0 ? `${uid}-option-${index}` : undefined
        }
        autoComplete="off"
        maxLength={160}
        placeholder={siteText(editableCopy, "d8afcd1e9059535a", "جست‌وجو…")}
        value={query}
        onFocus={() => setOpen(true)}
        onBlur={(event) => {
          if (
            !event.currentTarget.form?.contains(
              event.relatedTarget as Node | null,
            )
          ) {
            setOpen(false);
            setIndex(-1);
          }
        }}
        onChange={(event) => update(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && items.length) {
            event.preventDefault();
            setOpen(true);
            setIndex((current) => (current + 1) % items.length);
          } else if (event.key === "ArrowUp" && items.length) {
            event.preventDefault();
            setOpen(true);
            setIndex((current) =>
              current <= 0 ? items.length - 1 : current - 1,
            );
          } else if (event.key === "Escape") {
            setOpen(false);
            setIndex(-1);
          }
        }}
      />
      <button
        type="submit"
        aria-label={siteText(
          editableCopy,
          "a8e5d23d7806aac7",
          "نمایش نتایج جست‌وجو",
        )}
      >
        ⌕
      </button>
      {open && searchTerms(query).length > 0 && (
        <div className="search-popover">
          <div
            id={`${uid}-list`}
            role="listbox"
            aria-label={siteText(
              editableCopy,
              "c5281533f2f60554",
              "پیشنهادهای جست‌وجو",
            )}
          >
            {items.map((item, i) => (
              <div
                id={`${uid}-option-${i}`}
                role="option"
                aria-selected={i === index}
                key={`${item.type}-${item.id}`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => navigate(item)}
                className="search-option"
              >
                {item.image ? (
                  <Box
                    component="img"
                    className="search-option-image"
                    src={`/api/media/${encodeURIComponent(item.image)}/thumb`}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <span
                    className="search-option-image search-option-placeholder"
                    aria-hidden="true"
                  >
                    ✳
                  </span>
                )}
                <span className="search-option-copy">
                  <span className="search-option-title">{item.title}</span>
                  <small>{labels[item.type]}</small>
                </span>
                <span className="search-option-arrow" aria-hidden="true">
                  ↖
                </span>
              </div>
            ))}
          </div>
          <div role="status" className="search-status">
            {loading
              ? siteText(editableCopy, "ebfa44014b3f8020", "در حال جست‌وجو…")
              : error ||
                (items.length
                  ? siteText(
                      editableCopy,
                      "9638f6d807ac90eb",
                      "برای دیدن همه نتایج Enter را بزنید.",
                    )
                  : siteText(
                      editableCopy,
                      "8820dfe96d251bec",
                      "نتیجه‌ای یافت نشد.",
                    ))}
          </div>
        </div>
      )}
    </form>
  );
}
