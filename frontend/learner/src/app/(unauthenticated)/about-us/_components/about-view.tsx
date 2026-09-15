import Link from "next/link";
import { aboutHasContent, type AboutContent } from "@/lib/cms-content";
import type { PageChrome, PublicInstructor } from "@/lib/public-content";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import {
  catalogContainerClass,
  catalogGridClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { getLucideIcon } from "@/lib/lucide-icons";
import { SectionHeading, TextLink } from "@/components/landing/section-heading";
import { AboutPeople } from "./about-people";
import { AboutTopics } from "./about-topics";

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
  const showHero = Boolean(chrome.aboutKicker || about.hero.title || about.hero.subtitle);

  return (
    <main className="bg-background">
      {showHero ? (
        <CatalogHero
          eyebrow={chrome.aboutKicker || undefined}
          title={about.hero.title || undefined}
          subtitle={about.hero.subtitle || undefined}
        />
      ) : null}

      {about.visionCards.length > 0 ? (
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <div className="grid gap-2 sm:grid-cols-2">
              {about.visionCards.map((card) => {
                const Icon = card.iconName ? getLucideIcon(card.iconName) : null;
                return (
                  <div
                    key={card.key}
                    className="rounded-md border border-border bg-card p-3"
                  >
                    <div className="flex items-center gap-2">
                      {Icon ? (
                        <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                          <Icon className="size-3.5" />
                        </span>
                      ) : null}
                      {card.title ? (
                        <h2 className="text-sm font-semibold tracking-tight">
                          {card.title}
                        </h2>
                      ) : null}
                    </div>
                    {card.text ? (
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {card.text}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <AboutTopics values={about.values} offerings={about.offerings} chrome={chrome} />

      <AboutPeople
        directors={about.directors}
        employees={about.employees}
        chrome={chrome}
      />

      {preview.length > 0 ? (
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <SectionHeading
              title={chrome.aboutInstructorsTitle || undefined}
              action={
                chrome.aboutInstructorsAction && chrome.aboutInstructorsHref ? (
                  <TextLink href={chrome.aboutInstructorsHref}>
                    {chrome.aboutInstructorsAction}
                  </TextLink>
                ) : undefined
              }
            />
            <div className={catalogGridClass}>
              {preview.map((instructor) => (
                <CatalogInstructorCard
                  key={instructor.profileId}
                  href={`/instructors/${instructor.userId}`}
                  name={instructor.name}
                  specialty={instructor.expertise?.[0] ?? instructor.experience ?? ""}
                  avatarUrl={instructor.avatarUrl}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {(hasAbout || preview.length > 0) &&
      (chrome.aboutCtaTitle || chrome.aboutCtaBody || chrome.aboutCtaPrimaryLabel) ? (
        <section className="pb-10">
          <div className={catalogContainerClass}>
            <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-border bg-card p-4 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                {chrome.aboutCtaTitle ? (
                  <h2 className="text-sm font-semibold tracking-tight">
                    {chrome.aboutCtaTitle}
                  </h2>
                ) : null}
                {chrome.aboutCtaBody ? (
                  <p className="mt-1 text-sm text-muted-foreground">{chrome.aboutCtaBody}</p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {chrome.aboutCtaPrimaryLabel && chrome.aboutCtaPrimaryHref ? (
                  <Link
                    href={chrome.aboutCtaPrimaryHref}
                    className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    {chrome.aboutCtaPrimaryLabel}
                  </Link>
                ) : null}
                {chrome.aboutCtaSecondaryLabel && chrome.aboutCtaSecondaryHref ? (
                  <Link
                    href={chrome.aboutCtaSecondaryHref}
                    className="inline-flex h-8 items-center rounded-md border border-border px-3 text-sm font-medium hover:bg-muted"
                  >
                    {chrome.aboutCtaSecondaryLabel}
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </section>
      ) : null}
    </main>
  );
}
