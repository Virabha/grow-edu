"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useQueries, useQuery } from "@tanstack/react-query";
import {
  CatalogDiscountBadge,
  CatalogPrice,
  CatalogStatusBadge,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import { catalogChipScrollerClass } from "@/components/catalog/catalog-ui";
import { batchesApi, type Batch, type BatchesListResponse } from "@/lib/api/services/batches";
import { categoriesApi, type Category } from "@/lib/api/services/categories";
import { extraStr, featuredCourses, idList, type FeaturedCourse, type SectionCopy } from "@/lib/home-copy";
import { queryKeys } from "@/lib/query-keys";
import { cn } from "@/lib/utils";
import { CourseCover } from "../course-cover";
import { DeliveryBadge } from "../delivery-badge";
import { HomeSection } from "../primitives";

const LISTING_LIMIT = 20;
const CARD_LIMIT = 8;
const STALE_MS = 60_000;

type CardVariant = "portrait" | "compact" | "row";

type CardItem = {
  id: string;
  href: string;
  title: string;
  thumbnail: string | null;
  deliveryMode: string;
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
    deliveryMode: batch.deliveryMode,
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
    deliveryMode: pick.deliveryMode,
    categoryId: pick.categoryId,
  };
}

const gridClass: Record<CardVariant, string> = {
  portrait: "grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4",
  compact: "grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5",
  row: "grid gap-3 md:grid-cols-2 md:gap-4",
};

function CourseCard({ item, variant }: { item: CardItem; variant: CardVariant }) {
  const row = variant === "row";
  const price = typeof item.price === "number" ? item.price : null;
  const discount = !row && price !== null ? catalogDiscountPercent(price, item.compareAtPrice) : null;

  return (
    <Link
      href={item.href}
      className={cn(
        "group flex h-full overflow-hidden rounded-[18px] bg-(--h-card) outline-none transition-transform duration-200 hover:-translate-y-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-(--h-tint) motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        row ? "flex-row" : "flex-col",
      )}
    >
      <div className={cn("relative", row && "w-28 shrink-0 sm:w-40")}>
        <CourseCover
          title={item.title}
          image={item.thumbnail}
          sizes="(min-width: 1024px) 25vw, 50vw"
          className={row ? "h-full min-h-28" : variant === "compact" ? "aspect-[2/1]" : "aspect-square sm:aspect-[5/4]"}
        />
        {discount ? (
          <span className="absolute top-3 left-3">
            <CatalogDiscountBadge percent={discount} />
          </span>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3.5 sm:p-5">
        <h3 className="line-clamp-3 text-[0.9375rem] leading-snug font-semibold sm:text-base">{item.title}</h3>
        {item.instructor ? <p className="truncate text-sm text-muted-foreground">{item.instructor}</p> : null}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
          <DeliveryBadge mode={item.deliveryMode} />
          {item.eyebrow ? (
            <span className="text-xs text-muted-foreground first-letter:uppercase">{item.eyebrow.toLowerCase()}</span>
          ) : null}
          {item.status ? <CatalogStatusBadge status={item.status} /> : null}
        </div>
        {price !== null ? (
          <CatalogPrice price={price} currency={item.currency ?? "INR"} compareAtPrice={item.compareAtPrice} />
        ) : null}
      </div>
    </Link>
  );
}

function CardGrid({ items, variant }: { items: CardItem[]; variant: CardVariant }) {
  return (
    <ul className={cn(gridClass[variant], "h-tilt")}>
      {items.map((item) => (
        <li key={item.id}>
          <CourseCard item={item} variant={variant} />
        </li>
      ))}
    </ul>
  );
}

function GridSkeleton({ variant }: { variant: CardVariant }) {
  return (
    <div className={gridClass[variant]} aria-hidden>
      {[1, 2, 3, 4].map((key) => (
        <div key={key} className={cn("animate-pulse rounded-[18px] bg-muted", variant === "row" ? "h-32" : "h-64")} />
      ))}
    </div>
  );
}

function EmptyMessage({ text }: { text: string }) {
  return (
    <p className="rounded-[18px] bg-(--h-card) p-8 text-base text-muted-foreground" role="status">
      {text}
    </p>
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
    <div className={cn(catalogChipScrollerClass, "-mx-1 mb-6 h-auto gap-2 p-1")}>
      {filters.map((filter) => (
        <button
          key={filter.label}
          type="button"
          aria-pressed={active === filter.id}
          onClick={() => onChange(filter.id)}
          className={cn(
            "min-h-11 shrink-0 rounded-full px-5 text-sm whitespace-nowrap font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none",
            active === filter.id
              ? "bg-(--h-button) text-(--h-on-button)"
              : "border border-(--h-button-line) bg-(--h-card) hover:bg-(--h-blue) hover:text-white",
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
      : rows.slice(0, CARD_LIMIT).map((batch) =>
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
          <GridSkeleton variant={variant} />
        ) : items.length > 0 ? (
          <CardGrid items={items} variant={variant} />
        ) : (
          <EmptyMessage text={emptyText} />
        )}
      </HomeSection>
    );
  }

  const batchItems = rows
    .filter((batch) => batch.deliveryMode !== "RECORDED")
    .slice(0, CARD_LIMIT)
    .map((batch) =>
      itemFromBatch(batch, `/batches/${batch.slug}`, undefined, true),
    );
  const libraryItems = rows
    .filter((batch) => batch.deliveryMode === "RECORDED")
    .slice(0, CARD_LIMIT)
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
            <GridSkeleton variant="row" />
          ) : batchItems.length > 0 ? (
            <CardGrid items={batchItems} variant="row" />
          ) : (
            <EmptyMessage text={emptyText} />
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
          {isLoading ? <GridSkeleton variant="row" /> : <CardGrid items={libraryItems} variant="row" />}
        </HomeSection>
      ) : null}
    </>
  );
}
