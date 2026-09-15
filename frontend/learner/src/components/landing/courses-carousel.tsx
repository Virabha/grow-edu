"use client";

import { useBatches } from "@/lib/hooks/use-batches";
import {
  CatalogCardSkeleton,
  CatalogListingCard,
  CatalogPrice,
  CatalogStatusBadge,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
  catalogGridClass,
} from "@/components/catalog/catalog-ui";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import { SectionHeading, TextLink } from "./section-heading";

const deliveryLabels: Record<string, string> = {
  LIVE: "Live",
  RECORDED: "Recorded",
  HYBRID: "Live + recorded",
};

export function CoursesCarousel({ copy }: { copy: SectionCopy }) {
  const { data: listing, isLoading } = useBatches({ limit: 20 }, true);
  const rows = listing?.data ?? [];
  const batches = rows
    .filter((b) => b.deliveryMode !== "RECORDED")
    .slice(0, 8);
  const courses = rows
    .filter((b) => b.deliveryMode === "RECORDED")
    .slice(0, 8);

  const libraryTitle = extraStr(copy, "libraryTitle");
  const libraryKicker = extraStr(copy, "libraryKicker");
  const libraryActionLabel = extraStr(copy, "libraryActionLabel");
  const libraryActionHref = extraStr(copy, "libraryActionHref");
  const batchesAction =
    copy.actionLabel && copy.actionHref ? (
      <TextLink href={copy.actionHref}>{copy.actionLabel}</TextLink>
    ) : undefined;
  const libraryAction =
    libraryActionLabel && libraryActionHref ? (
      <TextLink href={libraryActionHref}>{libraryActionLabel}</TextLink>
    ) : undefined;

  const showBatches = isLoading || batches.length > 0;
  const showLibrary = isLoading || courses.length > 0;
  if (!showBatches && !showLibrary) return null;

  return (
    <>
      {showBatches ? (
        <section
          className="bg-background py-5"
          aria-labelledby={copy.title ? "batches-heading" : undefined}
        >
          <div className={catalogContainerClass}>
            <SectionHeading
              id="batches-heading"
              kicker={copy.kicker || undefined}
              title={copy.title || undefined}
              action={batchesAction}
            />
            {isLoading ? (
              <div className={catalogGridClass}>
                {[1, 2, 3, 4].map((i) => (
                  <CatalogCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className={catalogGridClass}>
                {batches.map((course) => {
                  const lead = course.teachers?.[0];
                  const instructorName = lead
                    ? [lead.firstName, lead.lastName].filter(Boolean).join(" ")
                    : null;
                  return (
                    <CatalogListingCard
                      key={course.batchId}
                      tone="batch"
                      href={`/batches/${course.slug}`}
                      title={course.title}
                      thumbnail={course.thumbnail}
                      eyebrow={deliveryLabels[course.deliveryMode] ?? course.deliveryMode}
                      meta={
                        instructorName ? (
                          <p className="truncate font-mono text-[11px] text-muted-foreground">
                            {instructorName}
                          </p>
                        ) : null
                      }
                      price={
                        <CatalogPrice
                          price={course.price}
                          currency={course.currency}
                          compareAtPrice={course.compareAtPrice}
                        />
                      }
                      badges={<CatalogStatusBadge status={course.status} />}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : null}

      {showLibrary ? (
        <section
          className="bg-background py-5"
          aria-labelledby={libraryTitle ? "home-courses-heading" : undefined}
        >
          <div className={catalogContainerClass}>
            <SectionHeading
              id="home-courses-heading"
              kicker={libraryKicker || undefined}
              title={libraryTitle || undefined}
              action={libraryAction}
            />
            {isLoading ? (
              <div className={catalogGridClass}>
                {[1, 2, 3, 4].map((i) => (
                  <CatalogCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <div className={catalogGridClass}>
                {courses.map((course) => (
                  <CatalogListingCard
                    key={course.batchId}
                    tone="course"
                    href={`/courses/${course.slug}`}
                    title={course.title}
                    thumbnail={course.thumbnail}
                    eyebrow={course.language || undefined}
                    price={
                      <CatalogPrice
                        price={course.price}
                        currency={course.currency}
                        compareAtPrice={course.compareAtPrice}
                      />
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
