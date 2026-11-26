"use client";
import Link from "next/link";
import { Container } from "@mui/material";
import {
  safeEmail,
  safeExternalUrl,
  safePhone,
} from "@/lib/content/safe-links";
import { siteText } from "@/lib/content/site-copy";
import { usePublicCopy } from "./public-copy-provider";
import { RichContent } from "./rich-content";

type NavItem = { path: string; label: string };
type Contact = {
  phone: string;
  email?: string;
  address?: string;
  hours?: string;
  mapUrl?: string;
  messengerUrl: string;
  messengers: { label: string; url: string }[];
};
const explorePaths = new Set([
  "/categories",
  "/products",
  "/services",
  "/industries",
  "/portfolio",
]);
function FooterIcon({ type }: { type: "phone" | "mail" | "pin" | "clock" }) {
  const paths = {
    phone: (
      <path d="M5 3h3l1.5 4-2 2a15 15 0 0 0 7.5 7.5l2-2L21 16v3c0 1.1-.9 2-2 2C10.2 20.4 3.6 13.8 3 5c0-1.1.9-2 2-2Z" />
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m4 7 8 6 8-6" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
  };
  return (
    <span className="footer-contact-icon" aria-hidden="true">
      <svg
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths[type]}
      </svg>
    </span>
  );
}
export function PublicFooter({
  navigation,
  footer,
  contact,
}: {
  navigation: NavItem[];
  footer: { text: string };
  contact: Contact;
}) {
  const copy = usePublicCopy();
  const explore = navigation.filter((item) => explorePaths.has(item.path));
  const company = navigation.filter((item) => !explorePaths.has(item.path));
  const phone = safePhone(contact.phone);
  const email = safeEmail(contact.email || "");
  const mapUrl = safeExternalUrl(contact.mapUrl || "");
  const messengers = contact.messengers.flatMap((item) => {
    const url = safeExternalUrl(item.url);
    return item.label && url ? [{ label: item.label, url }] : [];
  });
  const legacyMessenger = safeExternalUrl(contact.messengerUrl);
  const hasContact =
    phone ||
    email ||
    contact.address ||
    contact.hours ||
    messengers.length ||
    legacyMessenger;
  const brand = siteText(copy, "7ae60f35127afd9d", "نماد ایران");
  return (
    <footer className="site-footer">
      <div className="footer-ornament" aria-hidden="true" />
      <Container maxWidth="xl">
        <div className="footer-invitation">
          <div>
            <span className="footer-kicker">همراه ایده‌های شما</span>
            <h2>از ایده تا بسته‌بندی ماندگار</h2>
            <p>برای گفت‌وگو درباره نیاز و مسیر پروژه، همراه شما هستیم.</p>
          </div>
          <Link className="footer-cta" href="/consultation">
            درخواست مشاوره <span aria-hidden="true">↖</span>
          </Link>
        </div>
        <div className="footer-main">
          <div className="footer-about">
            <Link
              className="footer-brand"
              href="/"
              aria-label={`${brand}، صفحه اصلی`}
            >
              <span className="footer-brand-mark" aria-hidden="true">
                <span>{siteText(copy, "71072bc0f37a30ce", "ن")}</span>
              </span>
              <span className="footer-brand-name">
                {brand}
                <small>
                  {siteText(copy, "7d273487705f2539", "چاپ و بسته‌بندی")}
                </small>
              </span>
            </Link>
            <div className="footer-description">
              <RichContent
                value={
                  footer.text ||
                  siteText(
                    copy,
                    "c66fe0ba8e7c53d8",
                    "مهندسی، مشاوره و اجرای چاپ و بسته‌بندی",
                  )
                }
              />
            </div>
            <div className="footer-signature" aria-hidden="true">
              <span /> ✳ <span />
            </div>
          </div>
          {explore.length > 0 && (
            <nav className="footer-nav" aria-label="کاوش در سایت">
              <h3>کاوش کنید</h3>
              <ul>
                {explore.map((item) => (
                  <li key={item.path}>
                    <Link href={item.path}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          {company.length > 0 && (
            <nav className="footer-nav" aria-label="درباره و راهنما">
              <h3>نماد ایران</h3>
              <ul>
                {company.map((item) => (
                  <li key={item.path}>
                    <Link href={item.path}>{item.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <div className="footer-contact">
            <h3>در ارتباط باشیم</h3>
            {hasContact ? (
              <ul>
                {phone && (
                  <li>
                    <FooterIcon type="phone" />
                    <a href={`tel:${phone}`}>
                      <bdi dir="ltr">{contact.phone}</bdi>
                    </a>
                  </li>
                )}
                {email && (
                  <li>
                    <FooterIcon type="mail" />
                    <a href={`mailto:${email}`}>
                      <bdi dir="ltr">{email}</bdi>
                    </a>
                  </li>
                )}
                {contact.address && (
                  <li>
                    <FooterIcon type="pin" />
                    {mapUrl ? (
                      <a
                        href={mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {contact.address}
                      </a>
                    ) : (
                      <span>{contact.address}</span>
                    )}
                  </li>
                )}
                {contact.hours && (
                  <li>
                    <FooterIcon type="clock" />
                    <span>{contact.hours}</span>
                  </li>
                )}
              </ul>
            ) : (
              <p className="footer-contact-empty">
                برای اطلاعات تماس و ارسال پیام به صفحه ارتباط با ما سر بزنید.
              </p>
            )}
            {(messengers.length > 0 || legacyMessenger) && (
              <div className="footer-messengers">
                {messengers.map((item, i) => (
                  <a
                    key={`${item.url}-${i}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {item.label} <span aria-hidden="true">↖</span>
                  </a>
                ))}
                {legacyMessenger && (
                  <a
                    href={legacyMessenger}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {siteText(copy, "fe7502e0c446e5cf", "پیام‌رسان")}{" "}
                    <span aria-hidden="true">↖</span>
                  </a>
                )}
              </div>
            )}
            <Link className="footer-contact-link" href="/contact">
              صفحه تماس با ما <span aria-hidden="true">←</span>
            </Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            نماد ایران <i aria-hidden="true">✦</i> چاپ و بسته‌بندی
          </span>
          <a href="#main-content">
            بازگشت به ابتدای محتوا <span aria-hidden="true">↑</span>
          </a>
        </div>
      </Container>
    </footer>
  );
}
