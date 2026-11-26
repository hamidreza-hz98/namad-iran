import { getPublicSettings } from "@/lib/content/settings-cache";
import { defaultNav } from "@/lib/content/settings-shared";
import {
  safeEmail,
  safeExternalUrl,
  safePhone,
} from "@/lib/content/safe-links";
import { PublicCopyProvider } from "./public-copy-provider";
import { PublicShellClient } from "./shells-client";
import { getMegaMenus } from "@/lib/content/mega-menu";
export { AdminShell } from "./shells-client";
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [settings, megaMenus] = await Promise.all([
    getPublicSettings(),
    getMegaMenus(),
  ]);
  const nav = settings.navigation.filter(
    (item) =>
      item.active &&
      item.label &&
      defaultNav.some((entry) => entry.path === item.path),
  );
  const contact = {
    phone: safePhone(settings.contact.phone),
    email: safeEmail(settings.contact.email),
    address: settings.contact.address,
    hours: settings.contact.hours,
    mapUrl: safeExternalUrl(settings.contact.mapUrl),
    messengerUrl: safeExternalUrl(settings.contact.messengerUrl),
    messengers: settings.contact.messengers
      .filter((item) => item.label && safeExternalUrl(item.url))
      .map((item) => ({ label: item.label, url: safeExternalUrl(item.url) })),
  };
  return (
    <PublicCopyProvider copy={settings.siteCopy}>
      <PublicShellClient
        settings={{ navigation: nav, footer: settings.footer, contact }}
        megaMenus={megaMenus}
      >
        {children}
      </PublicShellClient>
    </PublicCopyProvider>
  );
}
