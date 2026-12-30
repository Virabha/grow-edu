import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Mail, Phone, Tag } from "lucide-react";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { getSiteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "grotutor courses and live batches are priced individually. Browse the catalogue to find the right fit — or contact us for team and institutional plans.",
};

const highlights = [
  {
    icon: Tag,
    title: "Per-course pricing",
    body: "Each batch and course carries its own price, displayed on the enrolment page. Pay only for what you want to learn.",
  },
  {
    icon: BookOpen,
    title: "One-time purchase",
    body: "Most offerings are a single payment with no recurring subscription. Once you enrol, access is yours for the duration of the batch.",
  },
  {
    icon: Mail,
    title: "Group and institutional plans",
    body: "Enrolling five or more learners from the same organisation? Write to us and we will put together a custom quote.",
  },
];

export default async function PricingPage() {
  const { general } = (await getSiteConfig()).settings;
  const email = general.contactEmail.trim();
  const phone = general.contactPhone.trim();

  return (
    <main className="bg-background">
      <MarketingHero
        tone="lime"
        art={["pie", "bars", "math"]}
        eyebrow="Pricing"
        title="Simple, transparent pricing"
        subtitle="Pay per course or batch — no subscription, no hidden fees. The price is shown on every enrolment page before you commit."
      />

      <section className="py-6 md:py-9">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 md:grid-cols-3">
            {highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="size-4 text-primary" />
                </div>
                <div className="flex-1">
                  <h2 className="h-display text-xl text-foreground md:text-2xl">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-base leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-card p-5 md:p-5">
            <h3 className="h-display text-2xl">Browse the catalogue</h3>
            <p className="mt-1 text-base leading-relaxed text-muted-foreground">
              The best way to see what grotutor costs is to browse our live
              batches and courses. Prices are listed on each enrolment page.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                href="/batches"
                className="inline-flex h-10 items-center rounded-md bg-primary px-5 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                Explore batches
              </Link>
              <Link
                href="/courses"
                className="inline-flex h-10 items-center rounded-md border border-(--h-button-line) bg-background px-5 text-sm font-semibold hover:bg-muted"
              >
                Browse courses
              </Link>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-card p-5 md:p-5">
            <h3 className="h-display text-2xl">Need a custom quote?</h3>
            <p className="mt-1 text-base leading-relaxed text-muted-foreground">
              For group enrolments, institutional licensing, or any other
              pricing questions, reach out and we will get back to you within
              two business days.
            </p>
            <div className="mt-5 space-y-3 text-sm text-muted-foreground">
              {email ? (
                <a href={`mailto:${email}`} className="flex items-center gap-2.5 hover:text-foreground">
                  <Mail className="size-4 shrink-0 text-primary" />
                  {email}
                </a>
              ) : null}
              {phone ? (
                <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-2.5 hover:text-foreground">
                  <Phone className="size-4 shrink-0 text-primary" />
                  {phone}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
