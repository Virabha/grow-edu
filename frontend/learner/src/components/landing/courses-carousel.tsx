"use client";

import { useState } from "react";
import { A11y, Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useBatches } from "@/lib/hooks/use-batches";
import { useCategories } from "@/lib/hooks/use-categories";
import type { Batch } from "@/lib/api/services/batches";
import {
  CatalogCardSkeleton,
  CatalogListingCard,
  CatalogPrice,
  CatalogStatusBadge,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogContainerClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
} from "@/components/catalog/catalog-ui";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import { SectionHeading, TextLink, ViewAllButton } from "./section-heading";

const deliveryLabels: Record<string, string> = {
  LIVE: "Live",
  RECORDED: "Recorded",
  HYBRID: "Live + recorded",
};

function ListingRail({
  items,
  tone,
}: {
  items: Batch[];
  tone: "batch" | "course";
}) {
  const multiple = items.length > 1;
  return (
    <Swiper
      className="catalog-swiper w-full"
      modules={[A11y, Autoplay, Navigation]}
      slidesPerView={1}
      spaceBetween={8}
      watchOverflow
      autoHeight
      loop={items.length > 2}
      speed={520}
      breakpoints={{
        640: { slidesPerView: 1, spaceBetween: 8 },
        1024: { slidesPerView: 2, spaceBetween: 10 },
      }}
      autoplay={
        multiple
          ? { delay: 4000, disableOnInteraction: false, pauseOnMouseEnter: true }
          : false
      }
    >
      {items.map((course) => {
        const lead = course.teachers?.[0];
        const instructorName = lead
          ? [lead.firstName, lead.lastName].filter(Boolean).join(" ")
          : null;
        return (
          <SwiperSlide key={course.batchId} className="h-auto">
            <CatalogListingCard
              tone={tone}
              href={tone === "batch" ? `/batches/${course.slug}` : `/courses/${course.slug}`}
              title={course.title}
              thumbnail={course.thumbnail}
              eyebrow={
                tone === "batch"
                  ? (deliveryLabels[course.deliveryMode] ?? course.deliveryMode)
                  : course.language || undefined
              }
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
              badges={
                tone === "batch" && course.status ? (
                  <CatalogStatusBadge status={course.status} />
                ) : null
              }
            />
          </SwiperSlide>
        );
      })}
    </Swiper>
  );
}

export function CoursesCarousel({ copy }: { copy: SectionCopy }) {
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const { data: categories = [] } = useCategories();
  const { data: listing, isLoading } = useBatches(
    { limit: 20, categoryId: activeCategoryId ?? undefined },
    true,
  );
  const rows = listing?.data ?? [];
  const batches = rows.filter((b) => b.deliveryMode !== "RECORDED").slice(0, 8);
  const courses = rows.filter((b) => b.deliveryMode === "RECORDED").slice(0, 8);
  const filters = [
    { id: null as string | null, label: "All" },
    ...categories
      .filter((c) => !c.parentCategoryId)
      .slice(0, 5)
      .map((c) => ({ id: c.categoryId, label: c.name })),
  ];

  const libraryTitle = extraStr(copy, "libraryTitle");
  const libraryKicker = extraStr(copy, "libraryKicker");
  const libraryActionLabel = extraStr(copy, "libraryActionLabel");
  const libraryActionHref = extraStr(copy, "libraryActionHref");
  const showBatches = isLoading || batches.length > 0;
  const showLibrary = isLoading || courses.length > 0;
  if (!showBatches && !showLibrary) return null;

  return (
    <>
      {showBatches ? (
        <section className="bg-background py-12 md:py-16" aria-labelledby={copy.title ? "batches-heading" : undefined}>
          <div className={catalogContainerClass}>
            <SectionHeading
              id="batches-heading"
              kicker={copy.kicker || undefined}
              title={copy.title || undefined}
              action={
                copy.actionLabel && copy.actionHref ? (
                  <TextLink href={copy.actionHref}>{copy.actionLabel}</TextLink>
                ) : undefined
              }
              size="marketing"
            />
            <div className="mb-5 flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  key={filter.label}
                  type="button"
                  onClick={() => setActiveCategoryId(filter.id)}
                  className={cn(
                    activeCategoryId === filter.id ? catalogPillActiveClass : catalogPillIdleClass,
                    "rounded-full",
                  )}
                >
                  {filter.label}
                </button>
              ))}
            </div>
            {isLoading ? (
              <div className="grid gap-2 lg:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <CatalogCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <ListingRail items={batches} tone="batch" />
            )}
            {copy.actionHref ? (
              <div className="mt-8 flex justify-center">
                <ViewAllButton href={copy.actionHref}>
                  {copy.actionLabel || "See all courses"}
                </ViewAllButton>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}

      {showLibrary ? (
        <section className="bg-background py-12 md:py-16" aria-labelledby={libraryTitle ? "home-courses-heading" : undefined}>
          <div className={catalogContainerClass}>
            <SectionHeading
              id="home-courses-heading"
              kicker={libraryKicker || undefined}
              title={libraryTitle || undefined}
              action={
                libraryActionLabel && libraryActionHref ? (
                  <TextLink href={libraryActionHref}>{libraryActionLabel}</TextLink>
                ) : undefined
              }
              size="marketing"
            />
            {isLoading ? (
              <div className="grid gap-2 lg:grid-cols-2">
                {[1, 2, 3, 4].map((i) => (
                  <CatalogCardSkeleton key={i} />
                ))}
              </div>
            ) : (
              <ListingRail items={courses} tone="course" />
            )}
          </div>
        </section>
      ) : null}
    </>
  );
}
