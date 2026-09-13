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
import { SectionHeading, TextLink } from "./section-heading";

const deliveryLabels: Record<string, string> = {
  LIVE: "Live",
  RECORDED: "Recorded",
  HYBRID: "Live + recorded",
};

export function CoursesCarousel() {
  const { data: listing, isLoading } = useBatches({ limit: 20 }, true);
  const rows = listing?.data ?? [];
  const batches = rows
    .filter((b) => b.deliveryMode !== "RECORDED")
    .slice(0, 8);
  const courses = rows
    .filter((b) => b.deliveryMode === "RECORDED")
    .slice(0, 8);

  return (
    <>
      <section className="bg-background py-5" aria-labelledby="batches-heading">
        <div className={catalogContainerClass}>
          <SectionHeading
            id="batches-heading"
            kicker="Timetable"
            title="Live batches"
            action={<TextLink href="/batches">All batches</TextLink>}
          />
          {isLoading ? (
            <div className={catalogGridClass}>
              {[1, 2, 3, 4].map((i) => (
                <CatalogCardSkeleton key={i} />
              ))}
            </div>
          ) : batches.length > 0 ? (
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
                    eyebrow={deliveryLabels[course.deliveryMode] ?? "Live"}
                    meta={
                      instructorName ? (
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          with {instructorName}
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
          ) : (
            <p className="text-sm text-muted-foreground">No live batches listed.</p>
          )}
        </div>
      </section>

      <section className="bg-background py-5" aria-labelledby="home-courses-heading">
        <div className={catalogContainerClass}>
          <SectionHeading
            id="home-courses-heading"
            kicker="Library"
            title="Career courses"
            action={<TextLink href="/courses">All courses</TextLink>}
          />
          {isLoading ? (
            <div className={catalogGridClass}>
              {[1, 2, 3, 4].map((i) => (
                <CatalogCardSkeleton key={i} />
              ))}
            </div>
          ) : courses.length > 0 ? (
            <div className={catalogGridClass}>
              {courses.map((course) => (
                <CatalogListingCard
                  key={course.batchId}
                  tone="course"
                  href={`/courses/${course.slug}`}
                  title={course.title}
                  thumbnail={course.thumbnail}
                  eyebrow={course.language || "Recorded"}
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
          ) : (
            <p className="text-sm text-muted-foreground">No courses listed.</p>
          )}
        </div>
      </section>
    </>
  );
}
