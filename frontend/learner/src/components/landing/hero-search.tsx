"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useCategories } from "@/lib/hooks/use-categories";
import {
  catalogChipWrapClass,
  catalogContainerClass,
  catalogMediaFrameClass,
  catalogPillIdleClass,
  catalogSearchBarClass,
  catalogSearchInputClass,
  catalogSearchSubmitClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function HeroSearch({
  headline,
  tagline,
  heroImageUrl,
  demoVideoUrl,
  mediaType,
  searchPlaceholder,
  searchButtonLabel,
}: {
  headline: string;
  tagline: string;
  heroImageUrl?: string;
  demoVideoUrl?: string;
  mediaType?: "image" | "video";
  searchPlaceholder?: string;
  searchButtonLabel?: string;
}) {
  const { data: categories = [] } = useCategories();
  const videoUrl = demoVideoUrl?.trim() || "";
  const imageUrl = heroImageUrl?.trim() || "";
  const useVideo = mediaType === "video" && Boolean(videoUrl);
  const showMedia = useVideo || Boolean(imageUrl);
  const chips = categories.filter((c) => !c.parentCategoryId).slice(0, 8);

  return (
    <section
      className="border-b border-border bg-card"
      aria-labelledby={headline ? "hero-heading" : undefined}
    >
      <div
        className={cn(
          catalogContainerClass,
          "grid items-center gap-5 py-5 max-lg:landscape:grid-cols-2 max-lg:landscape:gap-4 max-lg:landscape:py-3 lg:grid-cols-2 lg:gap-8 lg:py-8",
          !showMedia && "lg:grid-cols-1",
        )}
      >
        <div className="min-w-0">
          {headline ? (
            <h1
              id="hero-heading"
              className="line-clamp-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
            >
              {headline}
            </h1>
          ) : null}
          {tagline ? (
            <p className="mt-2 line-clamp-2 max-w-xl text-sm text-foreground/80">
              {tagline}
            </p>
          ) : null}

          <form
            action="/batches"
            method="get"
            role="search"
            className={cn(catalogSearchBarClass, "mt-4 max-w-xl")}
          >
            <span className="grid size-10 shrink-0 place-items-center">
              <Search className="size-3.5 text-muted-foreground" aria-hidden />
            </span>
            <input
              type="search"
              name="search"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder || "Search"}
              className={cn(catalogSearchInputClass, "min-w-0 outline-none")}
            />
            <button type="submit" className={catalogSearchSubmitClass} aria-label={searchButtonLabel || "Search"}>
              {searchButtonLabel || <Search className="size-3.5" aria-hidden />}
            </button>
          </form>

          {chips.length > 0 ? (
            <div className={cn(catalogChipWrapClass, "mt-3 max-w-xl")}>
              {chips.map((cat) => (
                <Link
                  key={cat.categoryId}
                  href={`/batches?category=${cat.categoryId}`}
                  className={catalogPillIdleClass}
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        {showMedia ? (
          <div className={cn(catalogMediaFrameClass, "dark:ring-1 dark:ring-white/15")}>
            {useVideo ? (
              <video
                src={videoUrl}
                autoPlay
                muted
                loop
                playsInline
                className="absolute inset-0 size-full object-cover"
              />
            ) : (
              <img
                src={imageUrl}
                alt=""
                className="absolute inset-0 size-full object-cover"
                loading="eager"
                fetchPriority="high"
              />
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
