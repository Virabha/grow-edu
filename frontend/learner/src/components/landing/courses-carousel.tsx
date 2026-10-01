"use client";

import { useState } from "react";
import { useQueries } from "@tanstack/react-query";
import { A11y, Autoplay, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { useBatches } from "@/lib/hooks/use-batches";
import { useCategories } from "@/lib/hooks/use-categories";
import { batchesApi, type Batch } from "@/lib/api/services/batches";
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
import { extraStr, featuredCourses, idList, type SectionCopy } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import { CourseShowcaseRail, showcaseFromBatch, showcaseFromPick } from "./course-showcase-card";
import { landingSectionClass } from "./landing-section";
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
          <SwiperSlide key={course.slug} className="h-auto">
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
                course.price !== undefined ? (
                  <CatalogPrice
                    price={course.price}
                    currency={course.currency ?? "INR"}
                    compareAtPrice={course.compareAtPrice}
                  />
                ) : (
                  <span className="text-xs text-muted-foreground">View details</span>
                )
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
  const featured = featuredCourses(copy);
  const split = extraStr(copy, "layout") === "split";
  const cardStyle = extraStr(copy, "cardStyle") || "portrait";
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const { data: categories = [] } = useCategories();
  const featuredQueries = useQueries({
    queries: featured.map((item) => ({
      queryKey: ["home-featured-batch", item.slug],
      queryFn: () => batchesApi.bySlug(item.slug),
      enabled: !split && Boolean(item.slug),
      staleTime: 60_000,
    })),
  });
  const { data: listing, isLoading } = useBatches(
    {
      limit: 20,
      categoryId: !split && featured.length > 0 ? undefined : activeCategoryId ?? undefined,
    },
    split || featured.length === 0,
  );
  const rows = listing?.data ?? [];
  const batches = rows.filter((b) => b.deliveryMode !== "RECORDED").slice(0, 8);
  const courses = rows.filter((b) => b.deliveryMode === "RECORDED").slice(0, 8);
  const parents = categories.filter((category) => !category.parentCategoryId);
  const picked = idList(copy, "categoryIds");
  const filterSource = picked.length
    ? picked
        .map((id) => parents.find((category) => category.categoryId === id))
        .filter((category): category is (typeof parents)[number] => Boolean(category))
    : parents.slice(0, 5);
  const filters = [
    { id: null as string | null, label: "All" },
    ...filterSource.map((category) => ({ id: category.categoryId, label: category.name })),
  ];
  const showcaseItems = (
    featured.length
      ? featured.map((item, index) => showcaseFromPick(item, featuredQueries[index]?.data))
      : rows.slice(0, 12).map(showcaseFromBatch)
  ).filter((item) => !activeCategoryId || item.categoryId === activeCategoryId);

  if (!split) {
    const waiting = featured.length === 0 && isLoading;
    if (!waiting && showcaseItems.length === 0) return null;
    return (
      <section className={landingSectionClass} aria-labelledby={copy.title ? "courses-heading" : undefined}>
        <div className={catalogContainerClass}>
          <SectionHeading
            id="courses-heading"
            kicker={copy.kicker || undefined}
            title={copy.title || undefined}
            action={
              copy.actionLabel && copy.actionHref ? (
                <TextLink href={copy.actionHref}>{copy.actionLabel}</TextLink>
              ) : undefined
            }
            size="marketing"
          />
          <FilterPills filters={filters} active={activeCategoryId} onChange={setActiveCategoryId} />
          {waiting ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <CatalogCardSkeleton key={i} />
              ))}
            </div>
          ) : cardStyle === "row" ? (
            <ListingRail
              items={(featured.length
                ? featuredQueries.flatMap((query) => (query.data ? [query.data] : []))
                : rows.slice(0, 12)
              ).filter((course) => !activeCategoryId || course.categoryId === activeCategoryId)}
              tone="course"
            />
          ) : (
            <CourseShowcaseRail items={showcaseItems} compact={cardStyle === "compact"} />
          )}
          {copy.actionHref ? (
            <div className="mt-8 flex justify-center">
              <ViewAllButton href={copy.actionHref}>{copy.actionLabel || "See all courses"}</ViewAllButton>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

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
        <section className={landingSectionClass} aria-labelledby={copy.title ? "batches-heading" : undefined}>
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
            <FilterPills filters={filters} active={activeCategoryId} onChange={setActiveCategoryId} />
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
        <section className={landingSectionClass} aria-labelledby={libraryTitle ? "home-courses-heading" : undefined}>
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

function FilterPills({
  filters,
  active,
  onChange,
}: {
  filters: { id: string | null; label: string }[];
  active: string | null;
  onChange: (id: string | null) => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter.label}
          type="button"
          onClick={() => onChange(filter.id)}
          className={cn(
            active === filter.id ? catalogPillActiveClass : catalogPillIdleClass,
            "rounded-full",
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
