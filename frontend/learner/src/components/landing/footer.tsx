import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, MapPin } from "lucide-react";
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
    <div className="min-w-0">
      <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        {heading}
      </h4>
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
    <footer className="border-t border-border bg-card pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="container mx-auto px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-5 sm:px-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:px-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]">
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:grid-cols-12">
          <div className="col-span-2 min-w-0 sm:col-span-4 lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2">
              <Image
                src={logo.lightLogo?.startsWith("http") ? logo.lightLogo : "/logo.png"}
                alt={logo.logoAlt || siteName}
                width={32}
                height={32}
                className="rounded-md"
              />
              <span className="text-sm font-semibold tracking-tight">{siteName}</span>
            </Link>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Batches, career courses, and coding tests for students and teachers.
            </p>
            {(email || phone || address) && (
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
            )}
            {socials.length > 0 ? (
              <div className="mt-3 flex gap-1.5">
                {socials.map((s) => {
                  const Icon = getSocialIcon(s.icon ?? s.platform);
                  return (
                    <a
                      key={s.id}
                      href={s.url ?? "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.platform}
                      className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:border-primary hover:text-primary"
                    >
                      <Icon className="size-3.5" />
                    </a>
                  );
                })}
              </div>
            ) : null}
          </div>
          {columns.map((c) => (
            <div key={c.key} className="lg:col-span-2">
              <FooterColumn heading={c.heading} items={c.items} />
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-col gap-1 border-t border-border py-3 font-mono text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            {footerSettings.copyrightText ||
              `© ${new Date().getFullYear()} ${siteName}`}
          </p>
          {footerSettings.footerNote ? <p>{footerSettings.footerNote}</p> : null}
        </div>
      </div>
    </footer>
  );
}
