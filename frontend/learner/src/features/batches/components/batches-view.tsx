"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { CalendarDays, GraduationCap, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  CatalogCardGridSkeleton,
  CatalogDiscountBadge,
  CatalogListingCard,
  CatalogPrice,
  CatalogStatusBadge,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogChipScrollerClass,
  catalogGridClass,
  catalogHeaderGapClass,
  catalogOverlayMetaClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
  catalogSearchInputClass,
  catalogToolbarRowClass,
  catalogToolbarSearchClass,
} from "@/components/catalog/catalog-ui";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { MarketingSection } from "@/components/landing/marketing-section";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { useBatches } from "@/lib/hooks/use-batches";
import type { Batch, BatchStatus } from "@/lib/api/services/batches";
import type { PageChrome } from "@/lib/public-content";

const STATUS_FILTERS: { label: string; value: BatchStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Upcoming", value: "UPCOMING" },
  { label: "Ongoing", value: "ONGOING" },
];

const HERO_IMAGE = "/images/landing/classroom-2.jpg";
const DEFAULT_SUBTITLE = "Live classes, recordings, and practice in one cohort.";

function formatSchedule(startDate: string | null, endDate: string | null): string {
  if (startDate && endDate) return `${formatDate(startDate)} – ${formatDate(endDate)}`;
  if (startDate) return `From ${formatDate(startDate)}`;
  if (endDate) return `Until ${formatDate(endDate)}`;
  return "Self-paced";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BatchesView({ chrome }: { chrome: PageChrome }) {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [status, setStatus] = useState<BatchStatus | "all">("all");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, isFetching } = useBatches({
    search: debouncedSearch.trim() || undefined,
    status: status === "all" ? undefined : status,
    page,
    limit: 12,
  });
  const batches = data?.data ?? [];
  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;
  const hasFilters = !!debouncedSearch.trim() || status !== "all";

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setPage(1);
  }

  return (
    <main className="bg-background">
      <MarketingHero
        eyebrow={chrome.batchesKicker || "Catalog"}
        title={chrome.batchesTitle || "Batches"}
        subtitle={chrome.batchesSubtitle || DEFAULT_SUBTITLE}
        imageSrc={HERO_IMAGE}
        imagePosition="center"
        headingId="batches-hero-heading"
      />

      <MarketingSection>
        <div className={catalogToolbarRowClass}>
          <form
            className={catalogToolbarSearchClass}
            onSubmit={(e) => e.preventDefault()}
            role="search"
          >
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search batches…"
              aria-label="Search batches"
              className={catalogSearchInputClass}
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-3" />
              </button>
            ) : null}
          </form>
          <div className={cn(catalogChipScrollerClass, "flex-1")}>
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                onClick={() => {
                  setStatus(f.value);
                  setPage(1);
                }}
                className={
                  status === f.value
                    ? catalogPillActiveClass
                    : catalogPillIdleClass
                }
              >
                {f.label}
              </button>
            ))}
            {hasFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className={catalogPillIdleClass}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <p className={cn(catalogHeaderGapClass, "text-sm text-muted-foreground")}>
          <span className="font-display text-base text-foreground">{total}</span>{" "}
          batch{total === 1 ? "" : "es"}
          {debouncedSearch.trim() ? (
            <span>
              {" "}
              matching{" "}
              <span className="text-foreground">
                &ldquo;{debouncedSearch.trim()}&rdquo;
              </span>
            </span>
          ) : null}
        </p>

        {isLoading ? (
          <CatalogCardGridSkeleton />
        ) : batches.length > 0 ? (
          <>
            <div
              className={cn(
                catalogGridClass,
                isFetching && "opacity-70 transition-opacity",
              )}
            >
              {batches.map((b) => (
                <BatchCard key={b.slug} batch={b} />
              ))}
            </div>
            {totalPages > 1 ? (
              <div className="mt-6">
                <Pagination
                  currentPage={page}
                  totalPages={totalPages}
                  onPageChange={setPage}
                  disabled={isFetching}
                />
              </div>
            ) : null}
          </>
        ) : (
          <CatalogEmpty
            icon={<GraduationCap className="size-5" />}
            title="No batches found."
            description={
              hasFilters
                ? "Try adjusting your search or filters."
                : "New cohorts will be announced here — check back soon."
            }
            action={
              hasFilters ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetFilters}
                  className="h-9 rounded-md"
                >
                  Clear filters
                </Button>
              ) : null
            }
          />
        )}
      </MarketingSection>
    </main>
  );
}

function BatchCard({ batch }: { batch: Batch }) {
  const discount =
    batch.price !== undefined
      ? catalogDiscountPercent(batch.price, batch.compareAtPrice)
      : null;

  return (
    <CatalogListingCard
      tone="batch"
      href={`/batches/${batch.slug}`}
      title={batch.title}
      thumbnail={batch.thumbnail}
      eyebrow={batch.targetExam ?? undefined}
      meta={
        <p className={catalogOverlayMetaClass}>
          <CalendarDays className="size-3.5 shrink-0 opacity-70" />
          {formatSchedule(batch.startDate, batch.endDate)}
        </p>
      }
      price={
        batch.price !== undefined ? (
          <CatalogPrice
            price={batch.price}
            currency={batch.currency ?? "INR"}
            compareAtPrice={batch.compareAtPrice}
          />
        ) : (
          <span className="text-xs text-muted-foreground">View details</span>
        )
      }
      badges={
        <>
          {discount !== null && discount > 0 ? (
            <CatalogDiscountBadge percent={discount} />
          ) : null}
          <CatalogStatusBadge status={batch.status} />
        </>
      }
    />
  );
}

export function BatchesSkeleton() {
  return (
    <main className="bg-background">
      <div className="h-[15rem] border-b border-border bg-muted/40 sm:h-[16rem] lg:h-[20rem]" />
      <div className="container mx-auto px-4 py-8">
        <CatalogCardGridSkeleton />
      </div>
    </main>
  );
}
