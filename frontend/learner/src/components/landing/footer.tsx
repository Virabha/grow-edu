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

const HIDDEN_FOOTER_PATHS = new Set([
  "/careers",
  "/contact",
  "/certificates",
  "/enrollments",
  "/notifications",
]);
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
        <h4 className="text-sm font-semibold text-white">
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
              className="text-sm text-white/70 transition-colors hover:text-white"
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
        <h4 className="text-sm font-semibold text-white">
          {heading}
        </h4>
      ) : null}
      {hours.length > 0 ? (
        <ul className="mt-2 space-y-1.5">
          {hours.map((item) => (
            <li
              key={item.id}
              className="flex items-start gap-1.5 text-sm text-white/70"
            >
              <Clock className="mt-0.5 size-3.5 shrink-0 text-white/50" />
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
                className="text-sm font-medium text-white hover:text-primary"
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

export function openingHours(config: SiteConfig): string[] {
  return footerKeys(config)
    .filter((key) => isHoursColumn(key, config.menuNames[key] || ""))
    .flatMap((key) => menuItems(config, key).filter(isHoursLine).map((item) => item.label.trim()));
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
    <footer
      id="site-footer"
      className="scroll-mt-20 bg-(--h-night) pb-[calc(var(--learner-tabbar-offset)+0.75rem)] text-white lg:pb-4"
    >
      <div className={`${catalogContainerClass} py-8 md:py-10`}>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-12">
          {hasBrand ? (
            <div className="col-span-2 min-w-0 sm:col-span-4 lg:col-span-4">
              <Link href="/" className="inline-flex items-center gap-2">
                {darkSrc || lightSrc ? (
                  <Image
                    src={darkSrc || lightSrc}
                    alt={logo.logoAlt || siteName}
                    width={48}
                    height={48}
                    className="rounded-md"
                  />
                ) : null}
                {siteName ? (
                  <span className="text-xl font-black tracking-tight text-white">{siteName}</span>
                ) : null}
              </Link>
              {tagline ? (
                <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/70">{tagline}</p>
              ) : null}
              {email || phone || address ? (
                <div className="mt-5 space-y-2.5 text-sm text-white/70">
                  {email ? (
                    <a href={`mailto:${email}`} className="flex items-center gap-2.5 hover:text-white">
                      <Mail className="size-4 shrink-0" />
                      {email}
                    </a>
                  ) : null}
                  {phone ? (
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                      className="flex items-center gap-2.5 hover:text-white"
                    >
                      <Phone className="size-4 shrink-0" />
                      {phone}
                    </a>
                  ) : null}
                  {address ? (
                    <p className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 size-4 shrink-0" />
                      {address}
                    </p>
                  ) : null}
                </div>
              ) : null}
              {socials.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {socials.map((social) => {
                    const Icon = getSocialIcon(social.icon ?? social.platform);
                    return (
                      <a
                        key={social.id}
                        href={social.url ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={social.platform}
                        className="grid size-9 place-items-center rounded-full border border-white/30 text-white/80 hover:border-primary hover:bg-primary hover:text-white"
                      >
                        <Icon className="size-4" />
                      </a>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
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
          <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-white/15 pt-4 text-xs text-white/65 sm:flex-row">
            {footerSettings.copyrightText ? <p>{footerSettings.copyrightText}</p> : null}
            {footerSettings.footerNote ? <p>{footerSettings.footerNote}</p> : null}
          </div>
        ) : null}
      </div>
    </footer>
  );
}
