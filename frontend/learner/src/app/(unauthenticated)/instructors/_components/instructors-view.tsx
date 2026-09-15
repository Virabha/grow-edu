"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogInstructorCard } from "@/components/catalog/catalog-instructor-card";
import { CatalogCardSkeleton } from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
  catalogGridClass,
  catalogSearchClass,
  catalogSearchInputClass,
  pressClass,
} from "@/components/catalog/catalog-ui";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { MarketingSection } from "@/components/landing/marketing-section";
import { useInstructors } from "@/lib/hooks/use-cms";
import type { PageChrome } from "@/lib/public-content";
import { cn } from "@/lib/utils";

const HERO_IMAGE = "/images/landing/classroom-1.jpg";

export function InstructorsView({ chrome }: { chrome: PageChrome }) {
  const { data: instructors, isLoading } = useInstructors();
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();

  const filtered = useMemo(() => {
    const list = instructors ?? [];
    if (!query) return list;
    return list.filter((person) => {
      const haystack = [
        person.name,
        person.experience,
        person.education,
        ...(person.expertise ?? []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [instructors, query]);

  const showFooter = Boolean(
    chrome.instructorsTeachKicker ||
      chrome.instructorsTeachHeading ||
      chrome.instructorsTeachBody ||
      chrome.instructorsTeachPrimaryLabel,
  );

  return (
    <main className="bg-background">
      <MarketingHero
        eyebrow={chrome.instructorsKicker || "Faculty"}
        title={chrome.instructorsTitle || "Our Instructors"}
        subtitle={
          chrome.instructorsSubtitle ||
          "Meet the teachers who run live batches and recorded courses."
        }
        imageSrc={HERO_IMAGE}
        imagePosition="center"
        headingId="instructors-hero-heading"
        primaryAction={
          chrome.instructorsTeachCta && chrome.instructorsTeachHref
            ? {
                href: chrome.instructorsTeachHref,
                label: chrome.instructorsTeachCta,
              }
            : {
                href: "/become-teacher",
                label: "Teach with us",
              }
        }
      />

      <CatalogToolbar
        leading={
          <p className="text-sm text-muted-foreground">
            <span className="font-mono text-base text-foreground">
              {filtered.length}
            </span>
            {query ? (
              <span>
                {" "}
                matching{" "}
                <span className="text-foreground">&ldquo;{search.trim()}&rdquo;</span>
              </span>
            ) : null}
          </p>
        }
        trailing={
          <form
            className={cn(catalogSearchClass, "w-full sm:w-44")}
            onSubmit={(e) => e.preventDefault()}
            role="search"
          >
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={chrome.instructorsSearchPlaceholder}
              aria-label={chrome.instructorsSearchPlaceholder || "Search"}
              className={catalogSearchInputClass}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="grid size-5 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </form>
        }
      />

      <MarketingSection
        eyebrow="Directory"
        title="Meet the faculty"
        description="Search by name, subject, or background."
      >
        {isLoading ? (
          <div className={catalogGridClass}>
            {Array.from({ length: 6 }).map((_, i) => (
              <CatalogCardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className={catalogGridClass}>
            {filtered.map((instructor) => (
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
        ) : (
          <CatalogEmpty
            icon={<Users className="size-5" />}
            title="No instructors yet."
            description={
              query
                ? "No faculty match that search."
                : "When instructors are published, they will appear here."
            }
            action={
              query ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 rounded-md"
                  onClick={() => setSearch("")}
                >
                  Clear search
                </Button>
              ) : chrome.instructorsTeachPrimaryLabel &&
                chrome.instructorsTeachPrimaryHref ? (
                <Button asChild size="sm" className="h-9 rounded-md">
                  <Link href={chrome.instructorsTeachPrimaryHref}>
                    {chrome.instructorsTeachPrimaryLabel}
                  </Link>
                </Button>
              ) : undefined
            }
          />
        )}
      </MarketingSection>

      {showFooter ? (
        <section className="border-b border-border pb-10 pt-2">
          <div className={catalogContainerClass}>
            <div className="flex flex-col items-start justify-between gap-4 rounded-md border border-border bg-card p-5 sm:flex-row sm:items-center">
              <div className="max-w-xl">
                {chrome.instructorsTeachKicker ? (
                  <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                    {chrome.instructorsTeachKicker}
                  </p>
                ) : null}
                {chrome.instructorsTeachHeading ? (
                  <h2 className="mt-1 font-display text-lg font-semibold tracking-tight">
                    {chrome.instructorsTeachHeading}
                  </h2>
                ) : null}
                {chrome.instructorsTeachBody ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {chrome.instructorsTeachBody}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                {chrome.instructorsTeachPrimaryLabel &&
                chrome.instructorsTeachPrimaryHref ? (
                  <Link
                    href={chrome.instructorsTeachPrimaryHref}
                    className={cn(
                      "inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90",
                      pressClass,
                    )}
                  >
                    {chrome.instructorsTeachPrimaryLabel}
                  </Link>
                ) : null}
                {chrome.instructorsTeachSecondaryLabel &&
                chrome.instructorsTeachSecondaryHref ? (
                  <Link
                    href={chrome.instructorsTeachSecondaryHref}
                    className={cn(
                      "inline-flex h-9 items-center rounded-md border border-border bg-background px-4 text-sm font-medium text-foreground hover:bg-muted",
                      pressClass,
                    )}
                  >
                    {chrome.instructorsTeachSecondaryLabel}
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
