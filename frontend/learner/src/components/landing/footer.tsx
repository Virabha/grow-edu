import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Mail, Phone, MapPin } from "lucide-react";
import { getSiteConfig, menuItems, type SiteMenuItem } from "@/lib/site-config";
import { getSocialIcon } from "@/lib/lucide-icons";
import { BRAND } from "@/lib/constants";

const FOOTER_COLUMNS = ["footer-1", "footer-2", "footer-3"] as const;

const COLUMN_HEADINGS: Record<string, string> = {
  "footer-1": "Learn",
  "footer-2": "Company",
  "footer-3": "Support",
};

function FooterColumn({ heading, items }: { heading: string; items: SiteMenuItem[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <h4 className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
        {heading}
      </h4>
      <ul className="mt-3 space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.url}
              target={item.openInNewTab ? "_blank" : undefined}
              rel={item.openInNewTab ? "noopener noreferrer" : undefined}
              className="group inline-flex items-center gap-1 text-sm text-background/70 transition-colors hover:text-background"
            >
              {item.label}
              <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

export async function Footer() {
  const config = await getSiteConfig();
  const { general, footer: footerSettings, logo } = config.settings;

  const siteName = general.siteName || BRAND.name;
  const email = general.contactEmail;
  const phone = general.contactPhone;
  const address = general.address;

  const columns = FOOTER_COLUMNS.map((key) => ({
    key,
    heading: COLUMN_HEADINGS[key] ?? key,
    items: menuItems(config, key),
  })).filter((c) => c.items.length > 0);

  const socials = footerSettings.showSocialLinks
    ? config.socialLinks.filter((s) => !!s.url)
    : [];

  return (
    <footer className="relative overflow-hidden bg-foreground text-background">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`,
        }}
        aria-hidden
      />

      <div className="relative container mx-auto px-4 pt-8 pb-3 sm:px-6 sm:pt-9 sm:pb-4 lg:px-8">
        {/*
          Flat 12-col grid: brand + each link group are siblings.
          Avoids nested grid / arbitrary grid-cols that failed to lay out in Chrome.
          lg: brand 5 cols, each link group 2 cols → LEARN | COMPANY | SUPPORT in one row.
        */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:items-start lg:gap-x-8">
          <div className="min-w-0 sm:col-span-2 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src={logo.lightLogo?.startsWith("http") ? logo.lightLogo : "/logo.png"}
                alt={logo.logoAlt || siteName}
                width={40}
                height={40}
                className="rounded-lg"
              />
              <span className="font-display text-xl font-medium tracking-tight">
                {siteName}
              </span>
            </Link>

            <p className="font-display mt-3 max-w-sm text-base leading-snug text-background/80 sm:text-[17px]">
              A learning house for serious people —{" "}
              <em className="text-primary">redefining the future</em> of online
              education in India.
            </p>

            {(email || phone || address) && (
              <div className="mt-4 space-y-1.5 text-xs text-background/65 sm:text-sm">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {email && (
                    <a
                      href={`mailto:${email}`}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-background"
                    >
                      <Mail className="size-3.5 shrink-0 text-primary" />
                      {email}
                    </a>
                  )}
                  {email && phone && (
                    <span className="hidden text-background/25 sm:inline" aria-hidden>
                      ·
                    </span>
                  )}
                  {phone && (
                    <a
                      href={`tel:${phone.replace(/[^+\d]/g, "")}`}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-background"
                    >
                      <Phone className="size-3.5 shrink-0 text-primary" />
                      {phone}
                    </a>
                  )}
                </div>
                {address && (
                  <p className="flex items-start gap-1.5 leading-relaxed">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    {address}
                  </p>
                )}
              </div>
            )}

            {socials.length > 0 && (
              <div className="mt-4 flex gap-2">
                {socials.map((s) => {
                  const Icon = getSocialIcon(s.icon ?? s.platform);
                  return (
                    <a
                      key={s.id}
                      href={s.url ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.platform}
                      className="flex size-8 items-center justify-center rounded-full border border-white/15 text-background/75 transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
                    >
                      <Icon className="size-3.5" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {columns.map((c) => (
            <div key={c.key} className="min-w-0 lg:col-span-2">
              <FooterColumn heading={c.heading} items={c.items} />
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-2.5 text-xs text-background/50 sm:flex-row sm:items-center">
          <p>
            {footerSettings.copyrightText ||
              `© ${new Date().getFullYear()} ${siteName}. All rights reserved.`}
          </p>
          {footerSettings.footerNote && (
            <p className="font-display italic text-background/40">
              {footerSettings.footerNote}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
