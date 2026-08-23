"use client";

import { useCallback, useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import useEmblaCarousel from "embla-carousel-react";
import {
  ChevronLeft,
  ChevronRight,
  Star,
  ArrowUpRight,
  BookOpen,
} from "lucide-react";
import { motion } from "framer-motion";
import { useBatches } from "@/lib/hooks/use-batches";
import { useCategories } from "@/lib/hooks/use-categories";
import { cn } from "@/lib/utils";

const deliveryLabels: Record<string, string> = {
  LIVE: "Live",
  RECORDED: "Recorded",
  HYBRID: "Live + recorded",
};

function formatPrice(price: string): string {
  const num = parseFloat(price);
  if (Number.isNaN(num)) return price;
  if (num >= 100000) return `₹${(num / 100000).toFixed(1)}L`;
  if (num >= 1000) return `₹${(num / 1000).toFixed(0)}K`;
  return `₹${Math.round(num).toLocaleString()}`;
}

export function CoursesCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: true,
    dragFree: false,
    slidesToScroll: 1,
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const autoplayRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const { data: categoriesData = [] } = useCategories();
  const { data: batchesResponse, isLoading } = useBatches(
    {
      categoryId: activeCategoryId ?? undefined,
      limit: 12,
    },
    true,
  );

  const courses = useMemo(
    () => batchesResponse?.data ?? [],
    [batchesResponse?.data],
  );
  const categoryFilters = useMemo(
    () => [
      { categoryId: null as string | null, label: "All" },
      ...categoriesData
        .slice(0, 5)
        .map((c) => ({ categoryId: c.categoryId as string, label: c.name })),
    ],
    [categoriesData],
  );

  const startAutoplay = useCallback(() => {
    if (autoplayRef.current) clearInterval(autoplayRef.current);
    autoplayRef.current = setInterval(() => emblaApi?.scrollNext(), 4500);
  }, [emblaApi]);

  const stopAutoplay = useCallback(() => {
    if (autoplayRef.current) clearInterval(autoplayRef.current);
    autoplayRef.current = null;
  }, []);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    const onReInit = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onReInit);
    startAutoplay();
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onReInit);
      stopAutoplay();
    };
  }, [emblaApi, startAutoplay, stopAutoplay]);

  useEffect(() => {
    if (emblaApi) {
      emblaApi.reInit();
    }
  }, [activeCategoryId, courses.length, emblaApi]);

  return (
    <section
      className="bg-muted/40 py-12 md:py-14"
      aria-labelledby="courses-heading"
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-7"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="font-display text-base italic text-primary">
                02
              </span>
              <span className="inline-block h-px w-8 bg-border" />
              Featured this term
            </div>
            <h2
              id="courses-heading"
              className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl"
            >
              Courses our students keep <em className="text-primary">finishing</em>.
            </h2>
          </div>
          <Link
            href="/batches"
            className="group inline-flex shrink-0 items-center gap-2 self-start border-b border-foreground pb-1 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary sm:self-end"
          >
            See all courses
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <div className="mb-5 flex flex-wrap gap-1.5">
          {categoryFilters.map((f) => (
            <button
              key={f.label}
              onClick={() => setActiveCategoryId(f.categoryId)}
              className={cn(
                "rounded-full border px-4 py-1.5 text-xs font-medium transition-all",
                activeCategoryId === f.categoryId
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-xl bg-card"
              />
            ))}
          </div>
        ) : (
          <div
            className="relative"
            onMouseEnter={stopAutoplay}
            onMouseLeave={startAutoplay}
          >
            <div className="overflow-hidden" ref={emblaRef}>
              <div className="flex gap-3">
                {courses.map((course) => {
                  const lead = course.teachers?.[0];
                  const instructorName = lead
                    ? [lead.firstName, lead.lastName].filter(Boolean).join(" ")
                    : "Instructor";
                  return (
                    <div
                      key={course.batchId}
                      className="min-w-0 shrink-0 basis-full sm:basis-1/2 lg:basis-1/3"
                    >
                      <Link
                        href={`/batches/${course.slug}`}
                        className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-[0_16px_36px_-18px_rgba(28,25,23,0.22)]"
                      >
                        <div
                          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                          aria-hidden
                        />

                        <div className="relative aspect-[2/1] overflow-hidden bg-muted">
                          {course.thumbnail ? (
                            <Image
                              src={course.thumbnail}
                              alt={course.title}
                              fill
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                              sizes="(max-width: 1024px) 100vw, 33vw"
                              unoptimized={course.thumbnail.startsWith("http")}
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-gradient-to-br from-muted via-muted/80 to-primary/10">
                              <BookOpen className="size-8 text-muted-foreground/35 transition-transform duration-300 group-hover:scale-110" />
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-foreground/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                          <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
                            <span className="rounded-full border border-white/20 bg-background/90 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-foreground backdrop-blur-md">
                              {deliveryLabels[course.deliveryMode] ?? "Live"}
                            </span>
                            <span className="flex items-center gap-0.5 rounded-full border border-white/15 bg-foreground/80 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-md">
                              <Star className="size-2.5 fill-amber-300 text-amber-300" />
                              5.0
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col px-3 pb-3 pt-2.5">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-primary">
                            {course.targetExam ?? "Batch"}
                          </p>
                          <h3 className="font-display mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
                            {course.title}
                          </h3>

                          <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
                            <p className="min-w-0 truncate text-[11px] text-muted-foreground">
                              with{" "}
                              <span className="font-medium text-foreground/75">
                                {instructorName}
                              </span>
                            </p>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <div className="text-right leading-none">
                                <span className="font-display text-base font-medium text-foreground">
                                  {formatPrice(String(course.price))}
                                </span>
                                {course.compareAtPrice !== null &&
                                  course.compareAtPrice > course.price && (
                                    <span className="ml-1 text-[10px] text-muted-foreground line-through">
                                      {formatPrice(
                                        String(course.compareAtPrice),
                                      )}
                                    </span>
                                  )}
                              </div>
                              <span className="flex size-7 items-center justify-center rounded-full border border-border bg-background text-foreground transition-all group-hover:scale-105 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground">
                                <ArrowUpRight className="size-3 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
            <button
              onClick={() => emblaApi?.scrollPrev()}
              className="absolute -left-3 top-1/2 hidden -translate-y-1/2 size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-all hover:border-primary hover:text-primary md:flex"
              aria-label="Previous"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => emblaApi?.scrollNext()}
              className="absolute -right-3 top-1/2 hidden -translate-y-1/2 size-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-all hover:border-primary hover:text-primary md:flex"
              aria-label="Next"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        )}

        {courses.length > 1 && (
          <div className="mt-5 flex justify-center gap-2">
            {courses.map((_, i) => (
              <button
                key={i}
                onClick={() => emblaApi?.scrollTo(i)}
                className={cn(
                  "h-1 rounded-full transition-all duration-300",
                  i === selectedIndex
                    ? "w-8 bg-foreground"
                    : "w-2 bg-foreground/20 hover:bg-foreground/40",
                )}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
