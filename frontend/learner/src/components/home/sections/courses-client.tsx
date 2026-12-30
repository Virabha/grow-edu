"use client";

import { useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { useQueries, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  CatalogDiscountBadge,
  CatalogPrice,
  CatalogStatusBadge,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import { letterMark } from "@/components/catalog/letter-mark";
import { SecureImage } from "@/components/ui/secure-image";
import { batchesApi, type Batch, type BatchesListResponse } from "@/lib/api/services/batches";
import { categoriesApi, type Category } from "@/lib/api/services/categories";
import { extraStr, featuredCourses, idList, type FeaturedCourse, type SectionCopy } from "@/lib/home-copy";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { HomeSection } from "../primitives";

const LISTING_LIMIT = 20;
const STALE_MS = 60_000;

const deliveryLabels: Record<string, string> = {
  LIVE: "Live",
  RECORDED: "Recorded",
  HYBRID: "Live + recorded",
};

type CardVariant = "portrait" | "compact" | "row";

type CardItem = {
  id: string;
  href: string;
  title: string;
  thumbnail: string | null;
  eyebrow?: string;
  instructor?: string | null;
  price?: number;
  currency?: string;
  compareAtPrice?: number | null;
  categoryId?: string | null;
  status?: string;
};

function instructorName(batch: Batch): string | null {
  const lead = batch.teachers?.[0];
  if (!lead) return null;
  return [lead.firstName, lead.lastName].filter(Boolean).join(" ") || null;
}

function itemFromBatch(batch: Batch, href: string, eyebrow: string | undefined, withStatus: boolean): CardItem {
  return {
    id: batch.slug,
    href,
    title: batch.title,
    thumbnail: batch.thumbnail,
    eyebrow,
    instructor: instructorName(batch),
    price: batch.price,
    currency: batch.currency,
    compareAtPrice: batch.compareAtPrice,
    categoryId: batch.categoryId,
    status: withStatus ? batch.status : undefined,
  };
}

function itemFromPick(pick: FeaturedCourse, loaded: Batch | undefined, variant: CardVariant): CardItem {
  const row = variant === "row";
  if (loaded) {
    return itemFromBatch(
      loaded,
      row || loaded.deliveryMode === "RECORDED" ? `/courses/${loaded.slug}` : `/batches/${loaded.slug}`,
      row ? loaded.language || undefined : loaded.level?.replaceAll("_", " "),
      false,
    );
  }
  return {
    id: pick.batchId,
    href: row || pick.deliveryMode === "RECORDED" ? `/courses/${pick.slug}` : `/batches/${pick.slug}`,
    title: pick.title,
    thumbnail: pick.thumbnail,
    categoryId: pick.categoryId,
  };
}

function scrollRail(rail: HTMLDivElement | null, direction: 1 | -1) {
  if (!rail) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  rail.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: reduce ? "auto" : "smooth" });
}

export function RailButtons({
  railRef,
  className,
}: {
  railRef: RefObject<HTMLDivElement | null>;
  className?: string;
}) {
  const button =
    "grid size-11 place-items-center rounded-full border border-foreground/25 text-foreground outline-none transition-colors hover:border-foreground focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none";
  return (
    <div className={cn("flex gap-2", className)}>
      <button type="button" aria-label="Previous" className={button} onClick={() => scrollRail(railRef.current, -1)}>
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button type="button" aria-label="Next" className={button} onClick={() => scrollRail(railRef.current, 1)}>
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}

function CourseCard({ item, variant }: { item: CardItem; variant: CardVariant }) {
  const row = variant === "row";
  const price = typeof item.price === "number" ? item.price : null;
  const discount = !row && price !== null ? catalogDiscountPercent(price, item.compareAtPrice) : null;

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-(--h-tint)",
        row ? "w-[88vw] flex-row gap-4 sm:w-[30rem]" : "flex-col gap-4",
        variant === "portrait" && "w-[80vw] sm:w-[22rem]",
        variant === "compact" && "w-[66vw] sm:w-72",
      )}
    >
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-md bg-(--h-ink-soft)",
          row ? "aspect-[4/3] w-28 self-start sm:w-40" : variant === "compact" ? "aspect-[2/1]" : "aspect-video",
        )}
      >
        {item.thumbnail ? (
          <SecureImage
            src={item.thumbnail}
            alt=""
            fallbackInitials={letterMark(item.title)}
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
          />
        ) : (
          <span
            className="h-display absolute inset-0 grid place-items-center text-4xl text-(--h-on-ink-muted)"
            aria-hidden
          >
            {letterMark(item.title)}
          </span>
        )}
        {discount ? (
          <span className="absolute top-3 left-3">
            <CatalogDiscountBadge percent={discount} />
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        {item.eyebrow || item.status ? (
          <div className="flex items-center gap-2">
            {item.eyebrow ? <p className="h-mono truncate text-muted-foreground">{item.eyebrow}</p> : null}
            {item.status ? <CatalogStatusBadge status={item.status} /> : null}
          </div>
        ) : null}
        <h3 className="line-clamp-2 text-lg leading-snug font-semibold group-hover:underline">{item.title}</h3>
        {item.instructor ? <p className="truncate text-sm text-muted-foreground">{item.instructor}</p> : null}
        {price !== null ? (
          <div className="mt-auto border-t border-(--h-line) pt-3">
            <CatalogPrice price={price} currency={item.currency ?? "INR"} compareAtPrice={item.compareAtPrice} />
          </div>
        ) : row ? (
          <p className="mt-auto border-t border-(--h-line) pt-3 text-xs text-muted-foreground">View details</p>
        ) : null}
      </div>
    </Link>
  );
}

function CardRail({ items, variant }: { items: CardItem[]; variant: CardVariant }) {
  const railRef = useRef<HTMLDivElement>(null);
  return (
    <div data-reveal>
      <div ref={railRef} className="h-rail pb-2">
        {items.map((item) => (
          <CourseCard key={item.id} item={item} variant={variant} />
        ))}
      </div>
      {items.length > 1 ? <RailButtons railRef={railRef} className="mt-6 justify-end max-sm:hidden" /> : null}
    </div>
  );
}

function RailSkeleton({ variant }: { variant: CardVariant }) {
  return (
    <div className="flex gap-5 overflow-hidden md:gap-8" aria-hidden>
      {[1, 2, 3].map((key) => (
        <div
          key={key}
          className={cn(
            "h-64 shrink-0 animate-pulse rounded-md bg-muted",
            variant === "row" ? "w-[88vw] sm:w-[30rem]" : variant === "compact" ? "w-[66vw] sm:w-72" : "w-[80vw] sm:w-[22rem]",
          )}
        />
      ))}
    </div>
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
  if (filters.length < 2) return null;
  return (
    <div className="mb-8 flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter.label}
          type="button"
          aria-pressed={active === filter.id}
          onClick={() => onChange(filter.id)}
          className={cn(
            "min-h-11 rounded-full border px-5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none",
            active === filter.id
              ? "border-foreground bg-foreground text-background"
              : "border-(--h-line) hover:border-foreground",
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}

export function CoursesClient({
  copy,
  categories,
  batches,
  heading,
  libraryHeading,
}: {
  copy: SectionCopy;
  categories: Category[];
  batches: BatchesListResponse | null;
  heading: ReactNode;
  libraryHeading: ReactNode;
}) {
  const featured = featuredCourses(copy);
  const split = extraStr(copy, "layout") === "split";
  const cardStyle = extraStr(copy, "cardStyle");
  const emptyText = extraStr(copy, "emptyText") || "No courses found.";
  const variant: CardVariant = cardStyle === "row" ? "row" : cardStyle === "compact" ? "compact" : "portrait";
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);

  const { data: categoryRows = [] } = useQuery({
    queryKey: queryKeys.categories.all(),
    queryFn: categoriesApi.getAll,
    initialData: categories.length > 0 ? categories : undefined,
    staleTime: STALE_MS,
  });
  const featuredQueries = useQueries({
    queries: featured.map((item) => ({
      queryKey: ["home-featured-batch", item.slug],
      queryFn: () => batchesApi.bySlug(item.slug),
      enabled: !split && Boolean(item.slug),
      staleTime: STALE_MS,
    })),
  });
  const listParams = {
    limit: LISTING_LIMIT,
    categoryId: !split && featured.length > 0 ? undefined : (activeCategoryId ?? undefined),
  };
  const { data: listing, isLoading } = useQuery({
    queryKey: queryKeys.batches.list(listParams),
    queryFn: () => batchesApi.list(listParams),
    enabled: split || featured.length === 0,
    initialData: activeCategoryId === null && batches ? batches : undefined,
    staleTime: STALE_MS,
  });
  const rows = listing?.data ?? [];

  const parents = categoryRows.filter((category) => !category.parentCategoryId);
  const picked = idList(copy, "categoryIds");
  const filterSource = picked.length
    ? picked
        .map((id) => parents.find((category) => category.categoryId === id))
        .filter((category): category is Category => Boolean(category))
    : parents.slice(0, 5);
  const filters = [
    { id: null as string | null, label: "All" },
    ...(filterSource.length > 0
      ? filterSource.map((category) => ({ id: category.categoryId, label: category.name }))
      : []),
  ];
  const pills = <FilterPills filters={filters} active={activeCategoryId} onChange={setActiveCategoryId} />;

  if (!split) {
    const waiting = featured.length === 0 && isLoading;
    const source = featured.length
      ? featured.map((pick, index) => itemFromPick(pick, featuredQueries[index]?.data, variant))
      : rows.slice(0, 12).map((batch) =>
          itemFromBatch(
            batch,
            variant === "row" || batch.deliveryMode === "RECORDED"
              ? `/courses/${batch.slug}`
              : `/batches/${batch.slug}`,
            variant === "row" ? batch.language || undefined : batch.level?.replaceAll("_", " "),
            false,
          ),
        );
    const items = source.filter((item) => !activeCategoryId || item.categoryId === activeCategoryId);
    if (!waiting && items.length === 0 && activeCategoryId === null) return null;

    return (
      <HomeSection tone="tint" labelledBy={copy.title ? "courses-heading" : undefined} label="Courses">
        {heading}
        {pills}
        {waiting ? (
          <RailSkeleton variant={variant} />
        ) : items.length > 0 ? (
          <CardRail items={items} variant={variant} />
        ) : (
          <p className="border-t border-(--h-line) pt-6 text-base text-muted-foreground" role="status">
            {emptyText}
          </p>
        )}
      </HomeSection>
    );
  }

  const batchItems = rows
    .filter((batch) => batch.deliveryMode !== "RECORDED")
    .slice(0, 8)
    .map((batch) =>
      itemFromBatch(batch, `/batches/${batch.slug}`, deliveryLabels[batch.deliveryMode] ?? batch.deliveryMode, true),
    );
  const libraryItems = rows
    .filter((batch) => batch.deliveryMode === "RECORDED")
    .slice(0, 8)
    .map((batch) => itemFromBatch(batch, `/courses/${batch.slug}`, batch.language || undefined, false));
  const showBatches = isLoading || batchItems.length > 0 || activeCategoryId !== null;
  const showLibrary = isLoading || libraryItems.length > 0;
  if (!showBatches && !showLibrary) return null;

  return (
    <>
      {showBatches ? (
        <HomeSection tone="tint" labelledBy={copy.title ? "batches-heading" : undefined} label="Batches">
          {heading}
          {pills}
          {isLoading ? (
            <RailSkeleton variant="row" />
          ) : batchItems.length > 0 ? (
            <CardRail items={batchItems} variant="row" />
          ) : (
            <p className="border-t border-(--h-line) pt-6 text-base text-muted-foreground" role="status">
              {emptyText}
            </p>
          )}
        </HomeSection>
      ) : null}
      {showLibrary ? (
        <HomeSection
          tone="paper"
          labelledBy={extraStr(copy, "libraryTitle") ? "home-courses-heading" : undefined}
          label="Course library"
        >
          {libraryHeading}
          {isLoading ? <RailSkeleton variant="row" /> : <CardRail items={libraryItems} variant="row" />}
        </HomeSection>
      ) : null}
    </>
  );
}
