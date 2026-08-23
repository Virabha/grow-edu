"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowUpRight, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCategories } from "@/lib/hooks/use-categories";
import type { Category } from "@/lib/api/services/categories";

const DEFAULT_COVER = "/images/landing/classroom-1.jpg";

const FALLBACK_COVERS = [
  DEFAULT_COVER,
  "/images/landing/study-1.jpg",
  "/images/landing/books.jpg",
  "/images/landing/classroom-2.jpg",
  "/images/landing/hero-student.jpg",
  "/images/landing/mentor-headline.jpg",
];

function coverFor(cat: Category, index: number): string {
  return (
    cat.imageUrl ||
    FALLBACK_COVERS[index % FALLBACK_COVERS.length] ||
    DEFAULT_COVER
  );
}

export function CategoriesSection() {
  const { data: categories = [], isLoading } = useCategories();
  const parentCategories = categories.filter((c) => !c.parentCategoryId);
  const featureLead =
    parentCategories.length % 3 === 2 || parentCategories.length === 1;

  return (
    <section
      className="relative overflow-hidden bg-background py-12 md:py-14"
      aria-labelledby="categories-heading"
    >
      <div
        className="pointer-events-none absolute -left-16 top-1/4 size-56 rounded-full bg-primary/5 blur-3xl"
        aria-hidden
      />

      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between md:mb-9"
        >
          <div className="max-w-xl">
            <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              <span className="font-display text-base italic text-primary">
                01
              </span>
              <span className="inline-block h-px w-8 bg-border" />
              Programmes of study
            </div>
            <h2
              id="categories-heading"
              className="font-display mt-3 text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl"
            >
              Pick the discipline that <em className="text-primary">moves</em>{" "}
              you.
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              From foundational academics to advanced executive AI programs —
              every track is built around real outcomes.
            </p>
          </div>
          <Link
            href="/batches"
            className="group inline-flex shrink-0 items-center gap-2 self-start border-b border-foreground pb-1 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary sm:self-end"
          >
            Browse the catalogue
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "animate-pulse rounded-xl bg-card",
                  i === 0
                    ? "aspect-[16/10] sm:col-span-2 sm:aspect-[21/9] lg:aspect-[16/10]"
                    : "aspect-[16/10]",
                )}
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
            {parentCategories.map((cat, i) => {
              const featured = featureLead && i === 0;
              const cover = coverFor(cat, i);
              const remote = Boolean(cat.imageUrl?.startsWith("http"));

              return (
                <motion.div
                  key={cat.categoryId}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: i * 0.05 }}
                  className={cn(featured && "sm:col-span-2")}
                >
                  <Link
                    href={`/courses?category=${cat.categoryId}`}
                    className="group relative block overflow-hidden rounded-xl border border-border/70 bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_18px_40px_-22px_rgba(28,25,23,0.22)]"
                  >
                    <div
                      className={cn(
                        "relative overflow-hidden bg-muted",
                        featured
                          ? "aspect-[16/10] sm:aspect-[21/9] lg:aspect-[16/10]"
                          : "aspect-[16/10]",
                      )}
                    >
                      <Image
                        src={cover}
                        alt={cat.name}
                        fill
                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                        sizes={
                          featured
                            ? "(max-width: 1024px) 100vw, 66vw"
                            : "(max-width: 768px) 100vw, 33vw"
                        }
                        unoptimized={remote}
                      />
                      {!cat.imageUrl && (
                        <div
                          className="absolute inset-0 bg-primary/25 mix-blend-multiply"
                          aria-hidden
                        />
                      )}
                      <div
                        className="absolute inset-0 bg-gradient-to-t from-foreground/90 via-foreground/35 to-foreground/5 transition-opacity duration-300 group-hover:from-foreground/95"
                        aria-hidden
                      />

                      <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-2 rounded-full border border-white/10 bg-background/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-foreground backdrop-blur-md">
                        <span className="font-display italic text-primary">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        Programme
                      </span>
                      <span
                        className="font-display pointer-events-none absolute right-3 top-3 text-xs font-semibold uppercase tracking-[0.2em] text-white/25"
                        aria-hidden
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>

                      <div
                        className={cn(
                          "absolute inset-x-0 bottom-0",
                          featured ? "p-4 sm:p-5" : "p-3.5 sm:p-4",
                        )}
                      >
                        <div className="flex items-end justify-between gap-3">
                          <div className="min-w-0">
                            <h3
                              className={cn(
                                "font-display font-medium leading-tight text-white",
                                featured
                                  ? "text-xl sm:text-2xl"
                                  : "line-clamp-1 text-lg",
                              )}
                            >
                              {cat.name}
                            </h3>
                            {cat.description && (
                              <p
                                className={cn(
                                  "mt-1.5 text-sm leading-relaxed text-white/70",
                                  featured
                                    ? "line-clamp-2 max-w-md"
                                    : "line-clamp-1",
                                )}
                              >
                                {cat.description}
                              </p>
                            )}
                            {typeof cat.coursesCount === "number" && (
                              <p className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                                <BookOpen className="size-2.5" />
                                {cat.coursesCount}{" "}
                                {cat.coursesCount === 1 ? "course" : "courses"}
                              </p>
                            )}
                          </div>
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-background/90 text-foreground backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-primary-foreground">
                            <ArrowUpRight className="size-3.5" />
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                      aria-hidden
                    />
                  </Link>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
