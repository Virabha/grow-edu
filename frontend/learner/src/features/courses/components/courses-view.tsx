"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { BookOpen, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import {
  CatalogCardGridSkeleton,
  CatalogDiscountBadge,
  CatalogListingCard,
  CatalogPrice,
  catalogDiscountPercent,
} from "@/components/catalog/catalog-listing-card";
import {
  catalogChipScrollerClass,
  catalogGridClass,
  catalogHeaderGapClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
  catalogSearchInputClass,
  catalogSelectTriggerClass,
  catalogToolbarRowClass,
  catalogToolbarSearchClass,
} from "@/components/catalog/catalog-ui";
import { MarketingHero } from "@/components/landing/marketing-hero";
import { MarketingSection } from "@/components/landing/marketing-section";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";
import { useBatches } from "@/lib/hooks/use-batches";
import { useCategories } from "@/lib/hooks/use-categories";
import type { Batch } from "@/lib/api/services/batches";
import type { PageChrome } from "@/lib/public-content";

type PriceFilter = "all" | "free" | "paid";
type SortBy = "default" | "price-asc" | "price-desc";

const PAGE_SIZE = 12;
const HERO_IMAGE = "/images/landing/study-1.jpg";
const DEFAULT_SUBTITLE = "Self-paced lectures, practice, and doubt support.";

export function CoursesView({ chrome }: { chrome: PageChrome }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const categoryId = searchParams.get("category") ?? undefined;

  const [search, setSearch] = useState(
    () => searchParams.get("search") ?? searchParams.get("q") ?? "",
  );
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("default");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setPage(1);
  }, [categoryId]);

  const { data: categories = [] } = useCategories();
  const selectedCategory = categoryId
    ? categories.find((c) => c.categoryId === categoryId)
    : undefined;

  const { data, isLoading, isFetching } = useBatches({
    search: debouncedSearch.trim() || undefined,
    categoryId,
    deliveryMode: "RECORDED",
    page,
    limit: PAGE_SIZE,
  });

  const total = data?.pagination?.total ?? 0;
  const totalPages = data?.pagination?.totalPages ?? 1;

  const displayed = useMemo(() => {
    const batches = data?.data ?? [];
    let result = batches;

    if (priceFilter === "free") {
      result = result.filter((b) => b.price === 0);
    } else if (priceFilter === "paid") {
      result = result.filter((b) => (b.price ?? 0) > 0);
    }

    if (sortBy === "price-asc") {
      result = [...result].sort((a, b) => (a.price ?? 0) - (b.price ?? 0));
    } else if (sortBy === "price-desc") {
      result = [...result].sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
    }

    return result;
  }, [data?.data, priceFilter, sortBy]);

  const hasFilters =
    !!debouncedSearch.trim() ||
    priceFilter !== "all" ||
    sortBy !== "default" ||
    !!categoryId;

  function resetFilters() {
    setSearch("");
    setPriceFilter("all");
    setSortBy("default");
    setPage(1);
    router.push("/courses");
  }

  const heroTitle = selectedCategory
    ? selectedCategory.name
    : chrome.coursesTitle || "Courses";
  const heroSubtitle = selectedCategory
    ? selectedCategory.description || chrome.coursesSubtitle || DEFAULT_SUBTITLE
    : chrome.coursesSubtitle || DEFAULT_SUBTITLE;

  const rootCategories = categories.filter((c) => !c.parentCategoryId);

  return (
    <main className="bg-background">
      <MarketingHero
        eyebrow={chrome.coursesKicker || "Catalog"}
        title={heroTitle}
        subtitle={heroSubtitle}
        imageSrc={HERO_IMAGE}
        imagePosition="center"
        headingId="courses-hero-heading"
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

          <div className={cn(catalogChipScrollerClass, "flex-1")}>
            <Link
              href="/courses"
              className={
                !categoryId ? catalogPillActiveClass : catalogPillIdleClass
              }
            >
              All
            </Link>
            {rootCategories.map((c) => (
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

          <div
            className="flex h-9 shrink-0 items-center gap-1.5"
            role="group"
            aria-label="Price filter"
          >
            {(["all", "free", "paid"] as PriceFilter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setPriceFilter(f);
                  setPage(1);
                }}
                aria-pressed={priceFilter === f}
                className={
                  priceFilter === f
                    ? catalogPillActiveClass
                    : catalogPillIdleClass
                }
              >
                {f === "all" ? "All" : f === "free" ? "Free" : "Paid"}
              </button>
            ))}
            <Select
              value={sortBy}
              onValueChange={(v) => {
                setSortBy(v as SortBy);
                setPage(1);
              }}
            >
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
                <CourseCard key={b.slug} batch={b} />
              ))}
            </div>
            {totalPages > 1 && priceFilter === "all" ? (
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

function CourseCard({ batch }: { batch: Batch }) {
  const discount =
    batch.price !== undefined
      ? catalogDiscountPercent(batch.price, batch.compareAtPrice)
      : null;

  return (
    <CatalogListingCard
      tone="course"
      href={`/courses/${batch.slug}`}
      title={batch.title}
      thumbnail={batch.thumbnail}
      eyebrow={batch.language || undefined}
      meta={
        batch.targetExam ? (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/90">
            {batch.targetExam}
          </p>
        ) : null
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
        discount !== null && discount > 0 ? (
          <CatalogDiscountBadge percent={discount} />
        ) : null
      }
    />
  );
}

export function CoursesSkeleton() {
  return (
    <main className="bg-background">
      <div className="h-[15rem] border-b border-border bg-muted/40 sm:h-[16rem] lg:h-[20rem]" />
      <div className="container mx-auto px-4 py-8">
        <CatalogCardGridSkeleton />
      </div>
    </main>
  );
}
