"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Briefcase, Layers, Users } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ContentBlockForm } from "@/components/admin/content-block-form";
import { AboutSettingsForm } from "@/features/cms/components/about-settings-form";
import { BannersSection } from "@/features/landing-hub/banners-section";
import { FaqsSection } from "@/features/landing-hub/faqs-section";
import { FooterSection } from "@/features/landing-hub/footer-section";
import { HeadlinesSection } from "@/features/landing-hub/headlines-section";
import { HeroSettingsForm } from "@/features/landing-hub/hero-settings-form";
import { TestimonialsSection } from "@/features/landing-hub/testimonials-section";
import { WhyChooseSection } from "@/features/landing-hub/why-choose-section";

const TABS = [
  { value: "banners", label: "Banners" },
  { value: "hero", label: "Hero" },
  { value: "headlines", label: "Headlines" },
  { value: "stats", label: "Stats" },
  { value: "why", label: "Why choose us" },
  { value: "testimonials", label: "Testimonials" },
  { value: "about", label: "About" },
  { value: "explore", label: "Explore" },
  { value: "workshop", label: "Workshop CTA" },
  { value: "pages", label: "Pages" },
  { value: "faq", label: "FAQ" },
  { value: "footer", label: "Footer" },
] as const;

const TAB_VALUES = new Set<string>(TABS.map((t) => t.value));

export function LandingHub() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab") ?? "banners";
  const tab = TAB_VALUES.has(tabParam) ? tabParam : "banners";

  return (
    <PageLayout
      header="Landing page"
      description="Homepage blocks, about content, and footer for the learner site."
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col gap-2.5"
      actions={
        <Button asChild variant="outline" size="sm" className="h-9">
          <Link href="/admin/home-sections">
            <Layers className="mr-1.5 size-3.5" />
            Section order
          </Link>
        </Button>
      }
    >
      <div className="flex shrink-0 flex-wrap gap-1.5">
        <HubCard
          href="/admin/landing/instructors"
          icon={Users}
          title="Instructors"
        />
        <HubCard
          href="/admin/landing/services"
          icon={Briefcase}
          title="Services"
        />
      </div>

      <Tabs
        id="landing-hub"
        value={tab}
        onValueChange={(value) => {
          router.replace(`/admin/landing?tab=${value}`, { scroll: false });
        }}
        className="flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        <TabsList className="h-auto shrink-0">
          {TABS.map((t) => (
            <TabsTrigger
              key={t.value}
              value={t.value}
              className="rounded-md px-2.5 py-1.5 text-xs sm:text-sm"
            >
              {t.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="banners" className="mt-3 min-h-0 flex-1 overflow-hidden">
          <BannersSection fillHeight />
        </TabsContent>
        <TabsContent value="hero" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <HeroSettingsForm />
        </TabsContent>
        <TabsContent value="headlines" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <HeadlinesSection />
        </TabsContent>
        <TabsContent value="stats" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ContentBlockForm blockKey="stats" />
        </TabsContent>
        <TabsContent value="why" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <WhyChooseSection />
        </TabsContent>
        <TabsContent value="testimonials" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <TestimonialsSection />
        </TabsContent>
        <TabsContent value="about" className="mt-3 min-h-0 flex-1 overflow-hidden">
          <AboutSettingsForm />
        </TabsContent>
        <TabsContent value="workshop" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ContentBlockForm blockKey="workshop-cta" />
        </TabsContent>
        <TabsContent value="explore" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ContentBlockForm blockKey="explore" />
        </TabsContent>
        <TabsContent value="pages" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <ContentBlockForm blockKey="page-chrome" />
        </TabsContent>
        <TabsContent value="faq" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <FaqsSection />
        </TabsContent>
        <TabsContent value="footer" className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <FooterSection />
        </TabsContent>
      </Tabs>
    </PageLayout>
  );
}

function HubCard({
  href,
  icon: Icon,
  title,
}: {
  href: string;
  icon: typeof Users;
  title: string;
}) {
  return (
    <Link
      href={href}
      className="group inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-medium hover:bg-muted/40"
    >
      <Icon className="size-3.5 text-primary" />
      <span>{title}</span>
      <ArrowUpRight className="size-3 text-muted-foreground group-hover:text-primary" />
    </Link>
  );
}
