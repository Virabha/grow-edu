"use client";

import Link from "next/link";
import Image from "next/image";
import {
  Facebook,
  Linkedin,
  Youtube,
  Instagram,
  ArrowUpRight,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import { BRAND } from "@/lib/constants";

const footerLinks = {
  Learn: [
    { label: "All batches", href: "/batches" },
    { label: "Academics", href: "/batches?category=academics" },
    {
      label: "Executive programs",
      href: "/batches?category=executive-and-certificate-program",
    },
    { label: "Languages", href: "/batches?category=language" },
    { label: "Instructors", href: "/instructors" },
  ],
  Company: [
    { label: "Become an instructor", href: "/become-teacher" },
    { label: "Privacy policy", href: "/privacy-policy" },
    { label: "Terms of service", href: "/terms" },
  ],
};

const socials = [
  { icon: Facebook, href: BRAND.social.facebook, label: "Facebook" },
  { icon: Linkedin, href: BRAND.social.linkedin, label: "LinkedIn" },
  { icon: Youtube, href: BRAND.social.youtube, label: "YouTube" },
  { icon: Instagram, href: BRAND.social.instagram, label: "Instagram" },
];

export function Footer() {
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
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-x-8">
          <div className="lg:col-span-5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="grotutor"
                width={40}
                height={40}
                className="rounded-lg"
              />
              <span className="font-display text-xl font-medium tracking-tight">
                grotutor
              </span>
            </Link>

            <p className="font-display mt-3 max-w-sm text-base leading-snug text-background/80 sm:text-[17px]">
              A learning house for serious people —{" "}
              <em className="text-primary">redefining the future</em> of online
              education in India.
            </p>

            <div className="mt-4 space-y-1.5 text-xs text-background/65 sm:text-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <a
                  href={`mailto:${BRAND.email}`}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-background"
                >
                  <Mail className="size-3.5 shrink-0 text-primary" />
                  {BRAND.email}
                </a>
                <span
                  className="hidden text-background/25 sm:inline"
                  aria-hidden
                >
                  ·
                </span>
                <a
                  href={`tel:${BRAND.phone.replace(/[^+\d]/g, "")}`}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-background"
                >
                  <Phone className="size-3.5 shrink-0 text-primary" />
                  {BRAND.phone}
                </a>
              </div>
              <p className="flex items-start gap-1.5 leading-relaxed">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                {BRAND.address}
              </p>
            </div>

            <div className="mt-4 flex gap-2">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex size-8 items-center justify-center rounded-full border border-white/15 text-background/75 transition-all hover:border-primary hover:bg-primary hover:text-primary-foreground"
                >
                  <s.icon className="size-3.5" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:gap-x-10 lg:col-span-4 lg:col-start-8 lg:gap-x-12">
            <div>
              <h4 className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                Learn
              </h4>
              <ul className="mt-3 space-y-2">
                {footerLinks.Learn.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="group inline-flex items-center gap-1 text-sm text-background/70 transition-colors hover:text-background"
                    >
                      {l.label}
                      <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-display text-[11px] font-medium uppercase tracking-[0.18em] text-primary">
                Company
              </h4>
              <ul className="mt-3 space-y-2">
                {footerLinks.Company.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="group inline-flex items-center gap-1 text-sm text-background/70 transition-colors hover:text-background"
                    >
                      {l.label}
                      <ArrowUpRight className="size-3 opacity-0 transition-opacity group-hover:opacity-100" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-2.5 text-xs text-background/50 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} grotutor. All rights reserved.
          </p>
          <p className="font-display italic text-background/40">
            Designed in Hyderabad. Built for India.
          </p>
        </div>
      </div>
    </footer>
  );
}
