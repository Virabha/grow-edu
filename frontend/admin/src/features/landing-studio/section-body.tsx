"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ContentBlockForm } from "@/components/admin/content-block-form";
import { AboutSettingsForm } from "@/features/cms/components/about-settings-form";
import { BannersSection } from "@/features/landing-hub/banners-section";
import { FaqsSection } from "@/features/landing-hub/faqs-section";
import { FooterSection } from "@/features/landing-hub/footer-section";
import { HeroSettingsForm } from "@/features/landing-hub/hero-settings-form";
import { TestimonialsSection } from "@/features/landing-hub/testimonials-section";
import { WhyChooseSection } from "@/features/landing-hub/why-choose-section";
import { HeroSlidesForm } from "./hero-slides-form";

export function SectionBody({ sectionKey }: { sectionKey: string }) {
  switch (sectionKey) {
    case "banners":
      return <BannersSection />;
    case "hero":
      return (
        <div className="space-y-3">
          <HeroSettingsForm />
          <HeroSlidesForm />
        </div>
      );
    case "stats":
      return <ContentBlockForm blockKey="stats" />;
    case "why":
      return <WhyChooseSection />;
    case "testimonials":
      return <TestimonialsSection />;
    case "about":
      return <AboutSettingsForm />;
    case "workshop":
      return <ContentBlockForm blockKey="workshop-cta" />;
    case "explore":
      return <ContentBlockForm blockKey="explore" />;
    case "faq":
      return <FaqsSection />;
    case "footer":
      return <FooterSection />;
    case "page-chrome":
      return <ContentBlockForm blockKey="page-chrome" />;
    case "instructors":
      return (
        <Jump
          href="/admin/landing/instructors"
          title="Instructor profiles"
          body="The heading is edited here. Profiles come from instructor accounts."
        />
      );
    case "services":
      return (
        <Jump
          href="/admin/landing/services"
          title="Service cards"
          body="The heading is edited here. Add or edit the service cards on their own screen."
        />
      );
    case "brands":
      return (
        <Jump
          href="/admin/brands"
          title="Partner logos"
          body="The heading is edited here. Logos are managed with brands."
        />
      );
    default:
      return null;
  }
}

function Jump({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-3 hover:bg-muted/40"
    >
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{body}</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
