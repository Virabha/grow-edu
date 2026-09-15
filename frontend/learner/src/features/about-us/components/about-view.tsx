import Link from "next/link";
import { aboutHasContent, type AboutContent } from "@/lib/cms-content";
import type { PageChrome, PublicInstructor } from "@/lib/public-content";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import {
  catalogContainerClass,
  catalogGridClass,
  catalogSectionClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { MarketingSection } from "@/components/landing/marketing-section";
import { StatsStrip } from "@/components/landing/stats-strip";
import { TextLink } from "@/components/landing/section-heading";
import { cn } from "@/lib/utils";
import { AboutCharter } from "./about-charter";
import { AboutNav, type AboutNavItem } from "./about-nav";
import { AboutPeople } from "./about-people";
import { AboutTopics } from "./about-topics";

const HERO_IMAGE = "/images/landing/classroom-2.jpg";

export function AboutView({
  about,
  instructors,
  chrome,
}: {
  about: AboutContent;
  instructors: PublicInstructor[];
  chrome: PageChrome;
}) {
  const preview = instructors.slice(0, 4);
  const hasAbout = aboutHasContent(about);
  const showHero = Boolean(
    chrome.aboutKicker || about.hero.title || about.hero.subtitle,
  );
  const ctaTitle = chrome.aboutCtaTitle || "Start with a batch";
  const ctaBody =
    chrome.aboutCtaBody || "Browse live batches or recorded courses.";
  const ctaPrimary = {
    href: chrome.aboutCtaPrimaryHref || "/batches",
    label: chrome.aboutCtaPrimaryLabel || "Browse batches",
  };
  const ctaSecondary = {
    href: chrome.aboutCtaSecondaryHref || "/become-teacher",
    label: chrome.aboutCtaSecondaryLabel || "Teach with us",
  };
  const showCta = hasAbout || preview.length > 0;

  const navItems: AboutNavItem[] = [
    about.visionCards.length > 0
      ? { id: "about-charter", label: "Story" }
      : null,
    about.values.length > 0 ? { id: "about-values", label: "Values" } : null,
    about.offerings.length > 0
      ? { id: "about-offerings", label: "Offerings" }
      : null,
    about.directors.length > 0 || about.employees.length > 0
      ? { id: "about-people", label: "People" }
      : null,
    preview.length > 0 ? { id: "about-faculty", label: "Faculty" } : null,
  ].filter((item): item is AboutNavItem => item !== null);

  return (
    <div className="bg-background">
      {showHero ? (
        <MarketingHero
          eyebrow={chrome.aboutKicker || "Institute"}
          title={about.hero.title || "About grotutor"}
          subtitle={about.hero.subtitle || undefined}
          imageSrc={HERO_IMAGE}
          imagePosition="68% center"
          headingId="about-hero-heading"
          primaryAction={ctaPrimary}
          secondaryAction={ctaSecondary}
        />
      ) : null}

      <StatsStrip />

      <AboutNav items={navItems} />

      <AboutCharter cards={about.visionCards} />

      <AboutTopics
        values={about.values}
        offerings={about.offerings}
        chrome={chrome}
      />

      <AboutPeople
        directors={about.directors}
        employees={about.employees}
        chrome={chrome}
      />

      {preview.length > 0 ? (
        <MarketingSection
          id="about-faculty"
          className="scroll-mt-[7.5rem]"
          title={chrome.aboutInstructorsTitle || undefined}
          actions={
            chrome.aboutInstructorsAction && chrome.aboutInstructorsHref ? (
              <div className="flex justify-end sm:items-end">
                <TextLink href={chrome.aboutInstructorsHref}>
                  {chrome.aboutInstructorsAction}
                </TextLink>
              </div>
            ) : undefined
          }
        >
          <div className={catalogGridClass}>
            {preview.map((instructor) => (
              <CatalogInstructorCard
                key={instructor.profileId}
                href={`/instructors/${instructor.userId}`}
                name={instructor.name}
                specialty={
                  instructor.expertise?.[0] ?? instructor.experience ?? ""
                }
                avatarUrl={instructor.avatarUrl}
              />
            ))}
          </div>
        </MarketingSection>
      ) : null}

      {showCta ? (
        <section className={cn(catalogSectionClass, "pb-10")}>
          <div className={catalogContainerClass}>
            <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-border bg-card p-5 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                <h2 className="font-display text-lg font-semibold tracking-tight">
                  {ctaTitle}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">{ctaBody}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={ctaPrimary.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90",
                    pressClass,
                  )}
                >
                  {ctaPrimary.label}
                </Link>
                <Link
                  href={ctaSecondary.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted",
                    pressClass,
                  )}
                >
                  {ctaSecondary.label}
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
