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
      actions={
        <Button asChild variant="outline" size="sm" className="h-9">
          <Link href="/admin/home-sections">
            <Layers className="mr-1.5 size-3.5" />
            Section order
          </Link>
        </Button>
      }
    >
      <div className="mb-3 grid gap-2 sm:grid-cols-2">
        <HubCard
          href="/admin/landing/instructors"
          icon={Users}
          title="Instructors"
          description="Faculty shown on the home page. Profiles live on user records."
        />
        <HubCard
          href="/admin/landing/services"
          icon={Briefcase}
          title="Services"
          description="Service offerings and applications on the public /services page."
        />
      </div>

      <Tabs
        id="landing-hub"
        value={tab}
        onValueChange={(value) => {
          router.replace(`/admin/landing?tab=${value}`, { scroll: false });
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList className="h-auto">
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
        <TabsContent value="banners" className="mt-3 min-h-0 flex-1">
          <BannersSection />
        </TabsContent>
        <TabsContent value="hero" className="mt-3">
          <HeroSettingsForm />
        </TabsContent>
        <TabsContent value="headlines" className="mt-3">
          <HeadlinesSection />
        </TabsContent>
        <TabsContent value="stats" className="mt-3">
          <ContentBlockForm blockKey="stats" />
        </TabsContent>
        <TabsContent value="why" className="mt-3">
          <WhyChooseSection />
        </TabsContent>
        <TabsContent value="testimonials" className="mt-3">
          <TestimonialsSection />
        </TabsContent>
        <TabsContent value="about" className="mt-3">
          <AboutSettingsForm />
        </TabsContent>
        <TabsContent value="workshop" className="mt-3">
          <ContentBlockForm blockKey="workshop-cta" />
        </TabsContent>
        <TabsContent value="explore" className="mt-3">
          <ContentBlockForm blockKey="explore" />
        </TabsContent>
        <TabsContent value="pages" className="mt-3">
          <ContentBlockForm blockKey="page-chrome" />
        </TabsContent>
        <TabsContent value="faq" className="mt-3">
          <FaqsSection />
        </TabsContent>
        <TabsContent value="footer" className="mt-3">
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
  description,
}: {
  href: string;
  icon: typeof Users;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="group flex items-start justify-between gap-3 rounded-md border border-border bg-card p-3 hover:bg-muted/40"
    >
      <div className="flex min-w-0 items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-muted/40 text-primary">
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <ArrowUpRight className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
    </Link>
  );
}
