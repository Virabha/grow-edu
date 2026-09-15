import Link from "next/link";
import Image from "next/image";
import { Clock, Mail, Phone, MapPin } from "lucide-react";
import {
  getSiteConfig,
  menuItems,
  type SiteConfig,
  type SiteMenuItem,
} from "@/lib/site-config";
import { getSocialIcon } from "@/lib/lucide-icons";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";

function footerKeys(config: SiteConfig): string[] {
  const keys = new Set<string>();
  for (const key of [...Object.keys(config.menus), ...Object.keys(config.menuNames)]) {
    if (key.startsWith("footer")) keys.add(key);
  }
  return Array.from(keys).sort();
}

const HIDDEN_FOOTER_PATHS = new Set(["/careers", "/contact"]);
const HIDDEN_FOOTER_LABELS = new Set(["careers", "help centre", "help center"]);

function footerItemPath(url: string): string {
  try {
    return new URL(url.trim(), "https://grotutor.com").pathname.replace(/\/+$/, "").toLowerCase() || "/";
  } catch {
    const path = url.trim().split(/[?#]/)[0] ?? "";
    return path.replace(/\/+$/, "").toLowerCase() || "/";
  }
}

function isHiddenFooterItem(item: SiteMenuItem): boolean {
  if (HIDDEN_FOOTER_LABELS.has(item.label.trim().toLowerCase())) return true;
  return HIDDEN_FOOTER_PATHS.has(footerItemPath(item.url));
}

function isHoursColumn(key: string, heading: string): boolean {
  if (key === "footer-3") return true;
  return /hour/i.test(heading);
}

function isHoursLine(item: SiteMenuItem): boolean {
  const label = item.label.trim();
  if (!label) return false;
  if (/join us/i.test(label)) return false;
  const path = footerItemPath(item.url);
  if (path === "#" || path === "/" || path === "/register" || path === "/contact") {
    return /am|pm|closed|–|—|-/i.test(label);
  }
  return /(?:am|pm).*(?:am|pm)|closed/i.test(label);
}

function FooterColumn({ heading, items }: { heading: string; items: SiteMenuItem[] }) {
  if (items.length === 0) return null;
  return (
    <div className="min-w-0 lg:col-span-2">
      {heading ? (
        <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {heading}
        </h4>
      ) : null}
      <ul className="mt-2 space-y-1.5">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.url}
              target={item.openInNewTab ? "_blank" : undefined}
              rel={item.openInNewTab ? "noopener noreferrer" : undefined}
              className="text-sm text-foreground/80 hover:text-primary"
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FooterHoursColumn({
  heading,
  items,
}: {
  heading: string;
  items: SiteMenuItem[];
}) {
  if (items.length === 0) return null;

  const hours = items.filter(isHoursLine);
  const links = items.filter((item) => !isHoursLine(item));

  return (
    <div className="min-w-0 lg:col-span-2">
      {heading ? (
        <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          {heading}
        </h4>
      ) : null}
      {hours.length > 0 ? (
        <ul className="mt-2 space-y-1.5">
          {hours.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-1.5 text-sm text-foreground/80"
            >
              <Clock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {links.length > 0 ? (
        <ul className={hours.length > 0 ? "mt-3 space-y-1.5" : "mt-2 space-y-1.5"}>
          {links.map((item) => (
            <li key={item.id}>
              <Link
                href={item.url}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                className="text-sm font-medium text-primary hover:opacity-90"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export async function Footer() {
  const config = await getSiteConfig();
  const { general, footer: footerSettings, logo } = config.settings;
  const siteName = general.siteName.trim();
  const tagline = general.tagline.trim();
  const email = general.contactEmail.trim();
  const phone = general.contactPhone.trim();
  const address = general.address.trim();
  const lightSrc = logo.lightLogo?.startsWith("http") ? logo.lightLogo : "";
  const darkSrc = logo.darkLogo?.startsWith("http") ? logo.darkLogo : lightSrc;

  const columns = footerKeys(config)
    .map((key) => {
      const heading = config.menuNames[key] || "";
      const hours = isHoursColumn(key, heading);
      const items = menuItems(config, key).filter((item) => {
        if (hours && isHoursLine(item)) return true;
        return !isHiddenFooterItem(item);
      });
      return { key, heading, items, hours };
    })
    .filter((column) => column.items.length > 0);

  const socials = footerSettings.showSocialLinks
    ? config.socialLinks.filter((link) => !!link.url)
    : [];

  const hasBrand = Boolean(lightSrc || darkSrc || siteName || tagline || email || phone || address || socials.length);

  return (
    <footer className="border-t border-border bg-card pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className={`${catalogContainerClass} pt-5`}>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-12">
          {hasBrand ? (
            <div className="col-span-2 min-w-0 sm:col-span-4 lg:col-span-4">
              <Link href="/" className="inline-flex items-center gap-2">
                {lightSrc ? (
                  <Image
                    src={lightSrc}
                    alt={logo.logoAlt || siteName}
                    width={32}
                    height={32}
                    className="rounded-md dark:hidden"
                  />
                ) : null}
                {darkSrc ? (
                  <Image
                    src={darkSrc}
                    alt={logo.logoAlt || siteName}
                    width={32}
                    height={32}
                    className="hidden rounded-md dark:block"
                  />
                ) : null}
                {siteName ? (
                  <span className="text-sm font-semibold tracking-tight">{siteName}</span>
                ) : null}
              </Link>
              {tagline ? (
                <p className="mt-2 max-w-sm text-sm text-muted-foreground">{tagline}</p>
              ) : null}
              {email || phone || address ? (
                <div className="mt-3 space-y-1 font-mono text-xs text-muted-foreground">
                  {email ? (
                    <a href={`mailto:${email}`} className="flex items-center gap-1.5 hover:text-foreground">
                      <Mail className="size-3.5 shrink-0" />
                      {email}
                    </a>
                  ) : null}
                  {phone ? (
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                      className="flex items-center gap-1.5 hover:text-foreground"
                    >
                      <Phone className="size-3.5 shrink-0" />
                      {phone}
                    </a>
                  ) : null}
                  {address ? (
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 size-3.5 shrink-0" />
                      {address}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {socials.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {socials.map((social) => {
                    const Icon = getSocialIcon(social.icon ?? social.platform);
                    return (
                      <a
                        key={social.id}
                        href={social.url ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.platform}
                        className="grid size-8 place-items-center rounded-md border border-border text-muted-foreground hover:border-primary hover:text-primary"
                      >
                        <Icon className="size-3.5" />
                      </a>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="min-w-0 lg:col-span-2">
            <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
              Faculty
            </h4>
            <ul className="mt-2 space-y-1.5">
              <li>
                <Link
                  href="/instructors"
                  className="text-sm text-foreground/80 hover:text-primary"
                >
                  Instructors
                </Link>
              </li>
              <li>
                <Link
                  href="/become-teacher"
                  className="text-sm text-foreground/80 hover:text-primary"
                >
                  Teach with us
                </Link>
              </li>
            </ul>
          </div>
          {columns.map((column) =>
            column.hours ? (
              <FooterHoursColumn
                key={column.key}
                heading={column.heading}
                items={column.items}
              />
            ) : (
              <FooterColumn
                key={column.key}
                heading={column.heading}
                items={column.items}
              />
            ),
          )}
        </div>
        {footerSettings.copyrightText || footerSettings.footerNote ? (
          <div className="mt-4 flex flex-col gap-1 border-t border-border py-3 font-mono text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            {footerSettings.copyrightText ? <p>{footerSettings.copyrightText}</p> : null}
            {footerSettings.footerNote ? <p>{footerSettings.footerNote}</p> : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
