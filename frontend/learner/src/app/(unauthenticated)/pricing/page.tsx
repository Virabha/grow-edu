import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Mail, Phone, Tag } from "lucide-react";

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

export default function PricingPage() {
  return (
    <main className="bg-background">
      <section className="border-b border-border bg-card py-16 md:py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              — Pricing —
            </p>
            <h1 className="font-display mt-4 text-4xl font-medium leading-tight tracking-tight text-foreground sm:text-5xl md:text-6xl">
              Simple, <em className="text-primary">transparent</em> pricing.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted-foreground">
              Pay per course or batch — no subscription, no hidden fees. The
              price is shown on every enrolment page before you commit.
            </p>
          </div>
        </div>
      </section>

      <section className="py-10 md:py-14">
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="space-y-6">
            {highlights.map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <item.icon className="size-4 text-primary" />
                </div>
                <div className="flex-1">
                  <h2 className="font-display text-xl font-medium leading-snug text-foreground sm:text-2xl">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-border bg-card p-7">
            <h3 className="font-display text-lg font-medium">Browse the catalogue</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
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
                className="inline-flex h-10 items-center rounded-md border border-border bg-background px-5 text-sm font-semibold hover:bg-muted"
              >
                Browse courses
              </Link>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-border bg-card p-7">
            <h3 className="font-display text-lg font-medium">Need a custom quote?</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              For group enrolments, institutional licensing, or any other
              pricing questions, reach out and we will get back to you within
              two business days.
            </p>
            <div className="mt-5 space-y-3 text-sm text-muted-foreground">
              <a
                href="mailto:contact@grotutor.com"
                className="flex items-center gap-2.5 hover:text-foreground"
              >
                <Mail className="size-4 shrink-0 text-primary" />
                contact@grotutor.com
              </a>
              <a
                href="tel:+916309046611"
                className="flex items-center gap-2.5 hover:text-foreground"
              >
                <Phone className="size-4 shrink-0 text-primary" />
                +91-6309046611
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
