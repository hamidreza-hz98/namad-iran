import { z } from "zod";
import { homeCopyFields, type HomeCopyKey } from "./home-copy";
import siteCopyRegistry from "./site-copy-registry.json";
import { connectDatabase } from "@/lib/db/connect";
import { SiteSettings } from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { ContentError } from "./taxonomy";
import { safeEmail, safeExternalUrl, safePhone } from "./safe-links";

import { pageNames, defaultNav, type StaticPage } from "./settings-shared";
const txt = (max: number) => z.string().trim().max(max);
const image = z.string().regex(/^(?:[a-f0-9]{24})?$/i);
const link = txt(2048).refine(
  (v) => !v || !!safeExternalUrl(v),
  "آدرس باید HTTPS معتبر و بدون اطلاعات ورود باشد.",
);
const order = z.number().int().min(0).max(1000000);
const seo = z
  .object({ title: txt(160), description: txt(320), shareImage: image })
  .strict();
const seoShape = Object.fromEntries(
  Object.keys(pageNames).map((key) => [
    key,
    seo.default({ title: "", description: "", shareImage: "" }),
  ]),
) as Record<StaticPage, z.ZodDefault<typeof seo>>;
export const settingsSchema = z
  .object({
    home: z.object({ title: txt(200), description: txt(6000) }).strict(),
    homeCopy: z
      .partialRecord(
        z.enum(Object.keys(homeCopyFields) as [HomeCopyKey, ...HomeCopyKey[]]),
        txt(1000),
      )
      .default({}),
    siteCopy: z
      .record(z.string().regex(/^[a-f0-9]{16}$/), txt(1000))
      .refine(
        (value) =>
          Object.keys(value).every((key) =>
            Object.hasOwn(siteCopyRegistry, key),
          ),
        "متن انتخاب‌شده معتبر نیست.",
      )
      .refine(
        (value) =>
          Object.entries(value).every(([key, text]) => {
            const entry = (
              siteCopyRegistry as Record<string, { default: string }>
            )[key];
            return (
              !text ||
              !entry ||
              (entry.default.match(/\{[a-z]+\}/g) || []).every((token) =>
                text.includes(token),
              )
            );
          }),
        "جای‌نگهدارهای متن مانند {current} و {total} باید حفظ شوند.",
      )
      .default({}),
    about: z.object({ title: txt(200), description: txt(12000) }).strict(),
    contact: z
      .object({
        title: txt(200),
        description: txt(6000),
        phone: txt(100).refine(
          (v) => !v || !!safePhone(v),
          "شماره معتبر وارد کنید.",
        ),
        email: txt(254).refine(
          (v) => !v || !!safeEmail(v),
          "ایمیل معتبر وارد کنید.",
        ),
        address: txt(1000),
        hours: txt(1000),
        mapUrl: link,
        messengerUrl: link,
        messengers: z
          .array(
            z
              .object({
                label: txt(100).min(1),
                url: link.refine(Boolean, "لینک را وارد کنید."),
              })
              .strict(),
          )
          .max(10),
      })
      .strict(),
    footer: z.object({ text: txt(1000) }).strict(),
    navigation: z
      .array(
        z
          .object({
            path: z
              .string()
              .refine((v) => defaultNav.some((n) => n.path === v)),
            label: txt(80).min(1),
            active: z.boolean(),
            order,
          })
          .strict(),
      )
      .length(defaultNav.length)
      .refine(
        (items) => new Set(items.map((i) => i.path)).size === defaultNav.length,
        "مسیر تکراری مجاز نیست.",
      ),
    faqs: z
      .array(
        z
          .object({
            question: txt(300).min(1),
            answer: txt(4000).min(1),
            active: z.boolean(),
            order,
          })
          .strict(),
      )
      .max(30),
    logos: z
      .array(
        z
          .object({
            name: txt(200).min(1),
            image: image.refine(Boolean, "تصویر را انتخاب کنید."),
            permitted: z.boolean(),
            active: z.boolean(),
            order,
          })
          .strict()
          .refine((v) => !v.active || v.permitted, {
            message: "انتشار لوگو نیازمند مجوز است.",
            path: ["permitted"],
          }),
      )
      .max(30),
    staticSeo: z.object(seoShape).strict(),
    updatedAt: z.string().nullable(),
  })
  .strict();
export type Settings = z.infer<typeof settingsSchema>;
export function defaultSettings(): Settings {
  return {
    home: { title: "", description: "" },
    homeCopy: {},
    siteCopy: {},
    about: { title: "", description: "" },
    contact: {
      title: "",
      description: "",
      phone: "",
      email: "",
      address: "",
      hours: "",
      mapUrl: "",
      messengerUrl: "",
      messengers: [],
    },
    footer: { text: "" },
    navigation: defaultNav.map((n) => ({ ...n })),
    faqs: [],
    logos: [],
    staticSeo: Object.fromEntries(
      Object.keys(pageNames).map((key) => [
        key,
        { title: "", description: "", shareImage: "" },
      ]),
    ) as Settings["staticSeo"],
    updatedAt: null,
  };
}
export function parseSettings(value: unknown): Settings {
  const result = settingsSchema.safeParse(value);
  if (!result.success) {
    const fields: Record<string, string> = {};
    for (const issue of result.error.issues)
      fields[issue.path.join(".")] ||= issue.message;
    throw new ContentError(
      400,
      "تنظیمات معتبر نیست؛ فیلدهای مشخص‌شده را بررسی کنید.",
      fields,
    );
  }
  return result.data;
}
export async function readSettings(): Promise<Settings> {
  await connectDatabase();
  const doc = await SiteSettings.findOne({ key: "site" }).lean();
  const defaults = defaultSettings();
  if (!doc) return defaults;
  const readSeo = (key: string) =>
    doc.staticSeo instanceof Map
      ? doc.staticSeo.get(key)
      : (
          doc.staticSeo as
            | Record<
                string,
                { title?: string; description?: string; shareImage?: unknown }
              >
            | undefined
        )?.[key];
  return {
    home: {
      title: doc.home?.title || "",
      description: doc.home?.description || "",
    },
    homeCopy: Object.fromEntries(
      Object.entries(
        Object.fromEntries(
          doc.homeCopy instanceof Map
            ? doc.homeCopy
            : Object.entries(doc.homeCopy || {}),
        ),
      ).filter(
        ([key, value]) => key in homeCopyFields && typeof value === "string",
      ),
    ) as Settings["homeCopy"],
    siteCopy: Object.fromEntries(
      Object.entries(
        Object.fromEntries(
          doc.siteCopy instanceof Map
            ? doc.siteCopy
            : Object.entries(doc.siteCopy || {}),
        ),
      ).filter(
        ([key, value]) =>
          Object.hasOwn(siteCopyRegistry, key) && typeof value === "string",
      ),
    ) as Settings["siteCopy"],
    about: {
      title: doc.about?.title || "",
      description: doc.about?.description || "",
    },
    contact: {
      title: doc.contact?.title || "",
      description: doc.contact?.description || "",
      phone: doc.contact?.phone || "",
      email: doc.contact?.email || "",
      address: doc.contact?.address || "",
      hours: doc.contact?.hours || "",
      mapUrl: doc.contact?.mapUrl || "",
      messengerUrl: doc.contact?.messengerUrl || "",
      messengers: (doc.contact?.messengers || []).map(
        (m: { label?: string; url?: string }) => ({
          label: m.label || "",
          url: m.url || "",
        }),
      ),
    },
    footer: { text: doc.footer?.text || "" },
    navigation: doc.navigation
      ? doc.navigation.map(
          (n: {
            path: string;
            label: string;
            active: boolean;
            order: number;
          }) => ({
            path: n.path,
            label: n.label,
            active: n.active,
            order: n.order,
          }),
        )
      : defaults.navigation,
    faqs: (doc.faqs || []).map(
      (f: {
        question: string;
        answer: string;
        active: boolean;
        order: number;
      }) => ({
        question: f.question,
        answer: f.answer,
        active: f.active,
        order: f.order,
      }),
    ),
    logos: (doc.logos || []).map(
      (l: {
        name: string;
        image?: unknown;
        permitted: boolean;
        active: boolean;
        order: number;
      }) => ({
        name: l.name,
        image: l.image ? String(l.image) : "",
        permitted: l.permitted,
        active: l.active,
        order: l.order,
      }),
    ),
    staticSeo: Object.fromEntries(
      Object.keys(pageNames).map((key) => {
        const entry = readSeo(key);
        return [
          key,
          {
            title: entry?.title || "",
            description: entry?.description || "",
            shareImage: entry?.shareImage ? String(entry.shareImage) : "",
          },
        ];
      }),
    ) as Settings["staticSeo"],
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : null,
  };
}
export async function saveSettings(input: Settings) {
  await connectDatabase();
  const images = [
    ...new Set(
      [
        ...input.logos.map((l) => l.image),
        ...Object.values(input.staticSeo).map((s) => s.shareImage),
      ].filter(Boolean),
    ),
  ];
  if (
    images.length &&
    (await Media.countDocuments({ _id: { $in: images }, isPublic: true })) !==
      images.length
  )
    throw new ContentError(
      400,
      "همه تصاویر انتخاب‌شده باید موجود و عمومی باشند.",
    );
  const { updatedAt, staticSeo, ...fields } = input;
  const seoFields = Object.fromEntries(
    Object.entries(staticSeo).map(([key, value]) => [
      key,
      {
        title: value.title,
        description: value.description,
        ...(value.shareImage ? { shareImage: value.shareImage } : {}),
      },
    ]),
  );
  try {
    if (!updatedAt) {
      if (await SiteSettings.exists({ key: "site" }))
        throw new ContentError(
          409,
          "تنظیمات تغییر کرده است؛ صفحه را تازه کنید.",
        );
      await SiteSettings.create({
        key: "site",
        ...fields,
        staticSeo: seoFields,
      });
    } else {
      if (Number.isNaN(Date.parse(updatedAt)))
        throw new ContentError(409, "نسخه تنظیمات معتبر نیست.");
      const result = await SiteSettings.findOneAndUpdate(
        { key: "site", updatedAt: new Date(updatedAt) },
        {
          $set: {
            ...fields,
            ...Object.fromEntries(
              Object.entries(seoFields).map(([key, value]) => [
                `staticSeo.${key}`,
                value,
              ]),
            ),
          },
        },
        { returnDocument: "after", runValidators: true },
      );
      if (!result)
        throw new ContentError(
          409,
          "تنظیمات تغییر کرده است؛ صفحه را تازه کنید.",
        );
    }
  } catch (error) {
    if ((error as { code?: number }).code === 11000)
      throw new ContentError(409, "تنظیمات تغییر کرده است؛ صفحه را تازه کنید.");
    throw error;
  }
}
