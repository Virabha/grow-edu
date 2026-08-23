"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, ChevronDown, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogToolbar } from "@/components/catalog/catalog-toolbar";
import { CatalogToolbarClearButton } from "@/components/catalog/catalog-toolbar-clear-button";
import {
  CatalogCardGridSkeleton,
  CatalogDiscountBadge,
  CatalogListingCard,
  CatalogPrice,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogChipScrollerClass,
  catalogContainerClass,
  catalogGridClass,
  catalogHeaderGapClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
  catalogSearchClass,
  catalogSearchInputClass,
  catalogSegmentButtonClass,
  catalogSegmentGroupClass,
  catalogSelectTriggerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { useBatches } from "@/lib/hooks/use-batches";
import { useCategories } from "@/lib/hooks/use-categories";
import type { Batch } from "@/lib/api/services/batches";

type PriceFilter = "all" | "free" | "paid";
type SortBy = "default" | "price-asc" | "price-desc";

const PAGE_SIZE = 12;

export default function CoursesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CoursesContent />
    </Suspense>
  );
}

function CoursesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryId = searchParams.get("category") ?? undefined;

  const [search, setSearch] = useState(() => searchParams.get("search") ?? "");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("default");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const debouncedSearch = useDebounce(search, 400);

  const { data: categories = [] } = useCategories();
  const selectedCategory = categoryId
    ? categories.find((c) => c.categoryId === categoryId)
    : undefined;

  const { data, isLoading, isFetching } = useBatches({
    search: debouncedSearch.trim() || undefined,
    categoryId,
    deliveryMode: "RECORDED",
    limit,
  });

  const total = data?.pagination?.total ?? 0;

  const displayed = useMemo(() => {
    const batches = data?.data ?? [];
    let result = batches;

    if (priceFilter === "free") {
      result = result.filter((b) => b.price === 0);
    } else if (priceFilter === "paid") {
      result = result.filter((b) => b.price > 0);
    }

    if (sortBy === "price-asc") {
      result = [...result].sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      result = [...result].sort((a, b) => b.price - a.price);
    }

    return result;
  }, [data?.data, priceFilter, sortBy]);

  const hasMore = (data?.data?.length ?? 0) < total;

  const hasFilters =
    !!debouncedSearch.trim() ||
    priceFilter !== "all" ||
    sortBy !== "default" ||
    !!categoryId;

  function resetFilters() {
    setSearch("");
    setPriceFilter("all");
    setSortBy("default");
    setLimit(PAGE_SIZE);
    router.push("/courses");
  }

  return (
    <>
      <CatalogHero
        eyebrow="Self-paced courses"
        title={
          selectedCategory ? (
            <>
              Courses in <em className="text-primary">{selectedCategory.name}</em>
            </>
          ) : (
            <>
              Learn at <em className="text-primary">your own pace.</em>
            </>
          )
        }
        subtitle={
          selectedCategory?.description ??
          "Recorded lectures, practice tests, and doubt support — learn on your schedule."
        }
      />

      <CatalogToolbar
        leading={
          <div className={catalogChipScrollerClass}>
            <Link
              href="/courses"
              className={
                !categoryId ? catalogPillActiveClass : catalogPillIdleClass
              }
            >
              All
            </Link>
            {categories
              .filter((c) => !c.parentCategoryId)
              .map((c) => (
                <Link
                  key={c.categoryId}
                  href={`/courses?category=${c.categoryId}`}
                  className={
                    c.categoryId === categoryId
                      ? catalogPillActiveClass
                      : catalogPillIdleClass
                  }
                >
                  {c.name}
                </Link>
              ))}
          </div>
        }
        trailing={
          <>
            <form
              className={cn(
                catalogSearchClass,
                "min-w-0 flex-1 sm:w-44 sm:flex-none",
              )}
              onSubmit={(e) => e.preventDefault()}
              role="search"
            >
              <Search className="size-3.5 shrink-0 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses…"
                aria-label="Search courses"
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

            <div
              role="group"
              aria-label="Price filter"
              className={catalogSegmentGroupClass}
            >
              {(["all", "free", "paid"] as PriceFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setPriceFilter(f)}
                  aria-pressed={priceFilter === f}
                  className={cn(
                    catalogSegmentButtonClass,
                    priceFilter === f
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-primary",
                  )}
                >
                  {f === "all" ? "All" : f === "free" ? "Free" : "Paid"}
                </button>
              ))}
            </div>

            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
              <SelectTrigger className={catalogSelectTriggerClass}>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Recommended</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters ? (
              <CatalogToolbarClearButton onClick={resetFilters} />
            ) : null}
          </>
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          <p className={cn(catalogHeaderGapClass, "text-sm text-muted-foreground")}>
            <span className="font-display text-base text-foreground">
              {displayed.length}
            </span>
            {total > displayed.length ? (
              <span className="text-muted-foreground"> of {total}</span>
            ) : null}{" "}
            course{displayed.length === 1 ? "" : "s"}
            {debouncedSearch.trim() ? (
              <span>
                {" "}
                for{" "}
                <span className="text-foreground">
                  &ldquo;{debouncedSearch.trim()}&rdquo;
                </span>
              </span>
            ) : null}
          </p>

          {isLoading ? (
            <CatalogCardGridSkeleton />
          ) : displayed.length > 0 ? (
            <>
              <div
                className={cn(
                  catalogGridClass,
                  isFetching && "opacity-70 transition-opacity",
                )}
              >
                {displayed.map((b) => (
                  <CourseCard key={b.batchId} batch={b} />
                ))}
              </div>
              {hasMore && priceFilter === "all" ? (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
                    disabled={isFetching}
                    className="h-9 gap-2 rounded-full px-5"
                  >
                    <ChevronDown className="size-4" />
                    {isFetching ? "Loading…" : "Load more"}
                  </Button>
                </div>
              ) : null}
            </>
          ) : (
            <CatalogEmpty
              icon={<BookOpen className="size-5" />}
              title="No courses found."
              description={
                hasFilters
                  ? "Try adjusting your search or filters."
                  : "Courses will appear here — check back soon."
              }
              action={
                hasFilters ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                    className="h-9 rounded-full"
                  >
                    Clear filters
                  </Button>
                ) : null
              }
            />
          )}
        </div>
      </section>
    </>
  );
}

function CourseCard({ batch }: { batch: Batch }) {
  const discount = catalogDiscountPercent(batch.price, batch.compareAtPrice);

  return (
    <CatalogListingCard
      href={`/courses/${batch.slug}`}
      title={batch.title}
      thumbnail={batch.thumbnail}
      placeholderIcon={BookOpen}
      eyebrow={batch.language || undefined}
      meta={
        batch.targetExam ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/90">
            {batch.targetExam}
          </p>
        ) : null
      }
      price={
        <CatalogPrice
          price={batch.price}
          currency={batch.currency}
          compareAtPrice={batch.compareAtPrice}
        />
      }
      badges={
        discount !== null && discount > 0 ? (
          <CatalogDiscountBadge percent={discount} />
        ) : null
      }
    />
  );
}

function PageSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-52 bg-foreground/10 md:h-60" />
      <div className="h-11 border-b border-border/60" />
      <div className={cn(catalogContainerClass, catalogSectionClass)}>
        <CatalogCardGridSkeleton />
      </div>
    </div>
  );
}
