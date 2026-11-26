import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authenticate } from "@/lib/auth/service";
import { sessionCookieName } from "@/lib/auth/security";
import { AdminPanel } from "@/components/admin-panel";
import { connectDatabase } from "@/lib/db/connect";
import {
  Category,
  Industry,
  Product,
  Project,
  Service,
  Taxonomy,
  Message,
  Banner,
} from "@/lib/db/models";
import { Media } from "@/lib/media/model";
import { Typography } from "@mui/material";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const number = (value: number) => value.toLocaleString("fa-IR");
const statuses = [
  { key: "new", label: "جدید", color: "#e5c996" },
  { key: "in_progress", label: "در حال پیگیری", color: "#8cb7a5" },
  { key: "answered", label: "پاسخ داده‌شده", color: "#7591a4" },
] as const;
const types: Record<string, string> = {
  contact: "تماس عمومی",
  consultation: "مشاوره",
  inquiry: "استعلام",
};
const dayKey = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);

export default async function AdminPage() {
  const admin = await authenticate(
    (await cookies()).get(sessionCookieName)?.value,
  );
  if (!admin) redirect("/admin/login");
  let data: {
    cards: { label: string; count: number; href: string; detail: string }[];
    breakdown: { label: string; count: number; color: string }[];
    daily: { key: string; label: string; count: number }[];
    content: {
      label: string;
      published: number;
      total: number;
      href: string;
    }[];
    recent: {
      id: string;
      name: string;
      type: string;
      status: string;
      date: string;
    }[];
  } | null = null;
  try {
    await connectDatabase();
    const now = new Date();
    const dates = Array.from(
      { length: 7 },
      (_, i) => new Date(now.getTime() - (6 - i) * 86400000),
    );
    const [
      categories,
      industries,
      products,
      projects,
      services,
      attributes,
      images,
      banners,
      messageGroups,
      dailyGroups,
      latest,
      publishedProducts,
      publishedProjects,
      publishedServices,
      publishedBanners,
    ] = await Promise.all([
      Category.countDocuments(),
      Industry.countDocuments(),
      Product.countDocuments(),
      Project.countDocuments(),
      Service.countDocuments(),
      Taxonomy.countDocuments(),
      Media.countDocuments(),
      Banner.countDocuments(),
      Message.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Message.aggregate<{ _id: string; count: number }>([
        {
          $match: {
            createdAt: { $gte: new Date(now.getTime() - 8 * 86400000) },
          },
        },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Tehran",
              },
            },
            count: { $sum: 1 },
          },
        },
      ]),
      Message.find()
        .sort({ createdAt: -1, _id: -1 })
        .limit(5)
        .select("name type status createdAt")
        .lean(),
      Product.countDocuments({ status: "published" }),
      Project.countDocuments({ status: "published" }),
      Service.countDocuments({ status: "published" }),
      Banner.countDocuments({ status: "published" }),
    ]);
    const breakdown = statuses.map((status) => ({
      ...status,
      count: messageGroups.find((item) => item._id === status.key)?.count ?? 0,
    }));
    data = {
      cards: [
        {
          label: "محصولات",
          count: products,
          href: "/admin/products",
          detail: `${number(publishedProducts)} منتشرشده`,
        },
        {
          label: "نمونه‌کارها",
          count: projects,
          href: "/admin/portfolio",
          detail: `${number(publishedProjects)} منتشرشده`,
        },
        {
          label: "خدمات",
          count: services,
          href: "/admin/services",
          detail: `${number(publishedServices)} منتشرشده`,
        },
        {
          label: "پیام‌های جدید",
          count: breakdown[0].count,
          href: "/admin/messages",
          detail: `${number(breakdown.reduce((sum, item) => sum + item.count, 0))} پیام در مجموع`,
        },
        {
          label: "دسته‌بندی‌ها",
          count: categories,
          href: "/admin/catalog/categories",
          detail: "گروه‌های محصولات",
        },
        {
          label: "صنایع",
          count: industries,
          href: "/admin/catalog/industries",
          detail: "حوزه‌های فعالیت",
        },
        {
          label: "ویژگی‌ها",
          count: attributes,
          href: "/admin/taxonomy",
          detail: "متریال، کاربرد و چاپ",
        },
        {
          label: "تصاویر",
          count: images,
          href: "/admin/media",
          detail: "کتابخانه رسانه",
        },
      ],
      breakdown,
      daily: dates.map((date) => ({
        key: dayKey(date),
        label: new Intl.DateTimeFormat("fa-IR", {
          timeZone: "Asia/Tehran",
          day: "numeric",
          month: "short",
        }).format(date),
        count:
          dailyGroups.find((item) => item._id === dayKey(date))?.count ?? 0,
      })),
      content: [
        {
          label: "محصولات",
          total: products,
          published: publishedProducts,
          href: "/admin/products",
        },
        {
          label: "نمونه‌کارها",
          total: projects,
          published: publishedProjects,
          href: "/admin/portfolio",
        },
        {
          label: "خدمات",
          total: services,
          published: publishedServices,
          href: "/admin/services",
        },
        {
          label: "بنرها",
          total: banners,
          published: publishedBanners,
          href: "/admin/banners",
        },
      ],
      recent: latest.map((item) => ({
        id: String(item._id),
        name: item.name,
        type: types[item.type] ?? item.type,
        status:
          statuses.find((s) => s.key === item.status)?.label ?? item.status,
        date: new Intl.DateTimeFormat("fa-IR", {
          dateStyle: "medium",
          timeZone: "Asia/Tehran",
        }).format(item.createdAt),
      })),
    };
  } catch {
    /* Do not expose database details. */
  }
  const totalMessages =
    data?.breakdown.reduce((sum, item) => sum + item.count, 0) ?? 0;
  const maxDaily = Math.max(1, ...(data?.daily.map((day) => day.count) ?? []));
  return (
    <AdminPanel username={admin.username}>
      <div className="dashboard-heading">
        <div>
          <Typography className="eyebrow">نمای کلی</Typography>
          <Typography
            component="h1"
            variant="h4"
            sx={{ fontWeight: 700, mt: 1 }}
          >
            داشبورد مدیریت
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            نگاهی به محتوا و پیام‌های سایت
          </Typography>
        </div>
        <Link className="dashboard-heading-link" href="/admin/messages">
          مشاهده صندوق پیام‌ها <span aria-hidden="true">↖</span>
        </Link>
      </div>
      {data ? (
        <>
          <div className="dashboard-grid">
            {data.cards.map((card) => (
              <Link
                className="dashboard-stat"
                href={card.href}
                key={card.label}
              >
                <span className="dashboard-stat-label">
                  {card.label}
                  <span aria-hidden="true">↖</span>
                </span>
                <strong>{number(card.count)}</strong>
                <small>{card.detail}</small>
              </Link>
            ))}
          </div>
          <div className="dashboard-charts">
            <section
              className="dashboard-panel dashboard-trend"
              aria-labelledby="trend-title"
            >
              <div className="dashboard-panel-heading">
                <div>
                  <h2 id="trend-title">روند پیام‌ها</h2>
                  <p>پیام‌های دریافتی در ۷ روز اخیر · به وقت تهران</p>
                </div>
                <span className="dashboard-badge">۷ روز اخیر</span>
              </div>
              {data.daily.every((day) => day.count === 0) ? (
                <p className="dashboard-empty">
                  در ۷ روز اخیر پیامی ثبت نشده است.
                </p>
              ) : (
                <div
                  className="dashboard-bar-chart"
                  role="img"
                  aria-label={`تعداد پیام‌ها در هفت روز اخیر: ${data.daily.map((day) => `${day.label}: ${number(day.count)}`).join("، ")}`}
                  dir="ltr"
                >
                  {data.daily.map((day) => (
                    <div className="dashboard-bar-column" key={day.key}>
                      <span>{number(day.count)}</span>
                      <div className="dashboard-bar-track">
                        <div
                          className="dashboard-bar"
                          style={{ height: `${(day.count / maxDaily) * 100}%` }}
                        />
                      </div>
                      <small>{day.label}</small>
                    </div>
                  ))}
                </div>
              )}
            </section>
            <section className="dashboard-panel" aria-labelledby="status-title">
              <div className="dashboard-panel-heading">
                <div>
                  <h2 id="status-title">وضعیت پیام‌ها</h2>
                  <p>همهٔ پیام‌های ثبت‌شده</p>
                </div>
              </div>
              <div className="dashboard-donut-wrap">
                <div
                  className="dashboard-donut"
                  role="img"
                  aria-label={data.breakdown
                    .map((item) => `${item.label}: ${number(item.count)}`)
                    .join("، ")}
                  style={{
                    background: totalMessages
                      ? `conic-gradient(#e5c996 0 ${(data.breakdown[0].count / totalMessages) * 100}%, #8cb7a5 ${(data.breakdown[0].count / totalMessages) * 100}% ${((data.breakdown[0].count + data.breakdown[1].count) / totalMessages) * 100}%, #7591a4 ${((data.breakdown[0].count + data.breakdown[1].count) / totalMessages) * 100}% 100%)`
                      : "#ffffff18",
                  }}
                >
                  <div>
                    <strong>{number(totalMessages)}</strong>
                    <small>کل پیام‌ها</small>
                  </div>
                </div>
                <div className="dashboard-legend">
                  {data.breakdown.map((item) => (
                    <div key={item.label}>
                      <span>
                        <i style={{ background: item.color }} />
                        {item.label}
                      </span>
                      <strong>{number(item.count)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>
            <section
              className="dashboard-panel"
              aria-labelledby="content-title"
            >
              <div className="dashboard-panel-heading">
                <div>
                  <h2 id="content-title">وضعیت انتشار محتوا</h2>
                  <p>تعداد منتشرشده از کل هر بخش</p>
                </div>
              </div>
              <div className="dashboard-progress-list">
                {data.content.map((item) => (
                  <Link
                    href={item.href}
                    key={item.label}
                    className="dashboard-progress-row"
                  >
                    <span>
                      <span>{item.label}</span>
                      <small>
                        {number(item.published)} از {number(item.total)}
                      </small>
                    </span>
                    <span className="dashboard-progress-track">
                      <span
                        style={{
                          width: `${item.total ? (item.published / item.total) * 100 : 0}%`,
                        }}
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
            <section className="dashboard-panel" aria-labelledby="recent-title">
              <div className="dashboard-panel-heading">
                <div>
                  <h2 id="recent-title">آخرین پیام‌ها</h2>
                  <p>۵ پیام اخیر صندوق</p>
                </div>
                <Link href="/admin/messages">مشاهده همه ↖</Link>
              </div>
              {data.recent.length ? (
                <ul className="dashboard-recent">
                  {data.recent.map((message) => (
                    <li key={message.id}>
                      <div>
                        <strong>{message.name}</strong>
                        <small>
                          {message.type} · {message.date}
                        </small>
                      </div>
                      <span>{message.status}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="dashboard-empty">هنوز پیامی ثبت نشده است.</p>
              )}
            </section>
          </div>
        </>
      ) : (
        <Typography role="alert" sx={{ mt: 4 }}>
          دریافت خلاصه اطلاعات ممکن نشد. دوباره صفحه را بارگذاری کنید.
        </Typography>
      )}
    </AdminPanel>
  );
}
