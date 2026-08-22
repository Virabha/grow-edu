"use client";

import { Suspense, useState, useMemo } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  BookOpen,
  Globe,
  Search,
  X,
  ChevronDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SecureImage } from "@/components/ui/secure-image";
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

  const [search, setSearch] = useState("");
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
      <section className="relative overflow-hidden bg-foreground py-10 text-background sm:py-14">
        <Image
          src="/images/landing/classroom-2.jpg"
          alt=""
          fill
          sizes="100vw"
          priority
          className="object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-foreground/85 via-foreground/65 to-foreground/45" />
        <div className="absolute inset-0 bg-primary/15 mix-blend-multiply" />
        <div className="container relative mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-background/70">
              <span className="inline-block h-px w-6 bg-background/30" />
              Self-paced courses
              <span className="inline-block h-px w-6 bg-background/30" />
            </p>
            <h1 className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight sm:text-4xl md:text-5xl">
              {selectedCategory ? (
                <>
                  Courses in{" "}
                  <em className="text-primary">{selectedCategory.name}</em>
                </>
              ) : (
                <>
                  Learn at{" "}
                  <em className="text-primary">your own pace.</em>
                </>
              )}
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-background/80 sm:text-base">
              {selectedCategory?.description ??
                "Recorded lectures, practice tests, and doubt support — learn on your schedule."}
            </p>
            <form
              className="mx-auto mt-6 flex max-w-xl items-center gap-2 rounded-full border border-white/20 bg-white/95 p-1.5 pl-4 shadow-lg backdrop-blur"
              onSubmit={(e) => e.preventDefault()}
              role="search"
            >
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses…"
                aria-label="Search courses"
                className="h-9 flex-1 border-0 bg-transparent px-1 text-sm text-foreground shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </form>
          </motion.div>
        </div>
      </section>

      <section className="border-b border-border/60 bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="scrollbar-hide flex items-center gap-2 overflow-x-auto py-2.5">
            <Link
              href="/courses"
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                !categoryId
                  ? "border-foreground bg-foreground text-background"
                  : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary",
              )}
            >
              All
            </Link>
            {categories
              .filter((c) => !c.parentCategoryId)
              .map((c) => {
                const active = c.categoryId === categoryId;
                return (
                  <Link
                    key={c.categoryId}
                    href={`/courses?category=${c.categoryId}`}
                    className={cn(
                      "shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-primary",
                    )}
                  >
                    {c.name}
                  </Link>
                );
              })}
          </div>
        </div>
      </section>

      <section className="py-5">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground sm:text-sm">
              <span className="font-display text-base text-foreground">
                {displayed.length}
              </span>
              {total > displayed.length && (
                <span className="text-muted-foreground"> of {total}</span>
              )}{" "}
              course{displayed.length === 1 ? "" : "s"}
              {debouncedSearch.trim() && (
                <span>
                  {" "}for{" "}
                  <span className="text-foreground">
                    &ldquo;{debouncedSearch.trim()}&rdquo;
                  </span>
                </span>
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Price filter"
                className="flex items-center gap-0.5 rounded-full border border-border p-0.5"
              >
                {(["all", "free", "paid"] as PriceFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setPriceFilter(f)}
                    aria-pressed={priceFilter === f}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                      priceFilter === f
                        ? "bg-foreground text-background"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {f === "all" ? "All" : f === "free" ? "Free" : "Paid"}
                  </button>
                ))}
              </div>
              <Select
                value={sortBy}
                onValueChange={(v) => setSortBy(v as SortBy)}
              >
                <SelectTrigger className="h-8 w-[148px] text-xs">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Recommended</SelectItem>
                  <SelectItem value="price-asc">Price: Low to High</SelectItem>
                  <SelectItem value="price-desc">
                    Price: High to Low
                  </SelectItem>
                </SelectContent>
              </Select>
              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resetFilters}
                  className="h-8 gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {isLoading ? (
            <CardGridSkeleton />
          ) : displayed.length > 0 ? (
            <>
              <div
                className={cn(
                  "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4",
                  isFetching && "opacity-70 transition-opacity",
                )}
              >
                {displayed.map((b) => (
                  <CourseCard key={b.batchId} batch={b} />
                ))}
              </div>
              {hasMore && priceFilter === "all" && (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    onClick={() => setLimit((prev) => prev + PAGE_SIZE)}
                    disabled={isFetching}
                    className="gap-2"
                  >
                    <ChevronDown className="size-4" />
                    {isFetching ? "Loading…" : "Load more courses"}
                  </Button>
                </div>
              )}
            </>
          ) : (
            <EmptyState onReset={resetFilters} hasFilters={hasFilters} />
          )}
        </div>
      </section>
    </>
  );
}

function CourseCard({ batch }: { batch: Batch }) {
  const compareAt = batch.compareAtPrice;
  const discount =
    compareAt && compareAt > batch.price
      ? Math.round(((compareAt - batch.price) / compareAt) * 100)
      : null;

  return (
    <Link
      href={`/courses/${batch.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="relative aspect-video overflow-hidden bg-muted">
        {batch.thumbnail ? (
          <SecureImage
            src={batch.thumbnail}
            alt={batch.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <BookOpen className="size-8 text-muted-foreground/30" />
          </div>
        )}
        {discount !== null && discount > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-foreground px-2 py-0.5 text-[10px] font-semibold text-background">
            −{discount}%
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {batch.targetExam && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
            {batch.targetExam}
          </p>
        )}
        <h3 className="font-display line-clamp-2 text-sm font-medium leading-snug text-foreground group-hover:text-primary">
          {batch.title}
        </h3>
        {batch.shortDescription && (
          <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
            {batch.shortDescription}
          </p>
        )}
        <div className="mt-auto flex items-center gap-1 pt-1.5">
          <Globe className="size-3 shrink-0 text-muted-foreground/50" />
          <span className="text-[11px] text-muted-foreground">
            {batch.language}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2 border-t border-border/60 pt-2">
          <div className="flex items-baseline gap-1.5">
            {batch.price === 0 ? (
              <span className="font-display text-base font-medium text-emerald-600">
                Free
              </span>
            ) : (
              <>
                <span className="font-display text-base font-medium text-foreground">
                  {batch.currency} {batch.price.toFixed(0)}
                </span>
                {compareAt && compareAt > batch.price && (
                  <span className="text-[11px] text-muted-foreground line-through">
                    {batch.currency} {compareAt.toFixed(0)}
                  </span>
                )}
              </>
            )}
          </div>
          <span
            aria-hidden="true"
            className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground transition-colors group-hover:text-primary"
          >
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}

function CardGridSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="overflow-hidden rounded-2xl border border-border bg-card"
        >
          <Skeleton className="aspect-video w-full rounded-none" />
          <div className="space-y-2 p-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-3 w-3/5" />
            <Skeleton className="mt-3 h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  hasFilters,
  onReset,
}: {
  hasFilters: boolean;
  onReset: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-muted/20 px-6 py-16 text-center"
    >
      <div className="grid size-16 place-items-center rounded-full bg-muted">
        <BookOpen className="size-7 text-muted-foreground/50" />
      </div>
      <p className="font-display text-lg font-medium">No courses found.</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        {hasFilters
          ? "Try adjusting your search or filters."
          : "Courses will appear here — check back soon."}
      </p>
      {hasFilters && (
        <Button variant="outline" size="sm" onClick={onReset} className="mt-2">
          Clear filters
        </Button>
      )}
    </motion.div>
  );
}

function PageSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-56 bg-foreground/10" />
      <div className="h-12 border-b border-border/60" />
      <div className="container mx-auto px-4 py-5 sm:px-6 lg:px-8">
        <CardGridSkeleton />
      </div>
    </div>
  );
}
