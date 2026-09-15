"use client";

import Link from "next/link";
import { Search } from "lucide-react";
import { useCategories } from "@/lib/hooks/use-categories";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function HeroSearch({
  kicker,
  headline,
  tagline,
  heroImageUrl,
  demoVideoUrl,
  mediaType,
  searchPlaceholder,
  searchButtonLabel,
}: {
  kicker?: string;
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
      className="relative isolate overflow-hidden border-b border-border bg-background"
      aria-labelledby={headline ? "hero-heading" : undefined}
    >
      {showMedia ? (
        <div className="absolute inset-0" aria-hidden>
          {useVideo ? (
            <video
              src={videoUrl}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 size-full object-cover object-[72%_center]"
            />
          ) : (
            <img
              src={imageUrl}
              alt=""
              className="absolute inset-0 size-full object-cover object-[72%_center]"
              loading="eager"
              fetchPriority="high"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background from-[18%] via-background/88 via-[58%] to-background/35 lg:bg-gradient-to-r lg:from-background lg:from-[10%] lg:via-background/90 lg:via-[46%] lg:to-background/10" />
          <div className="absolute inset-y-0 left-0 hidden w-[min(52%,28rem)] bg-background/50 lg:block" />
        </div>
      ) : null}

      <div
        className={cn(
          catalogContainerClass,
          "relative z-[1] flex min-h-[17.5rem] items-end py-6 sm:min-h-[19rem] sm:items-center sm:py-7 lg:h-[22.5rem] lg:min-h-0 lg:max-h-[25rem] lg:py-8",
        )}
      >
        <div className="min-w-0 max-w-xl">
          {kicker ? (
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
              {kicker}
            </p>
          ) : null}
          {headline ? (
            <h1
              id="hero-heading"
              className={cn(
                kicker && "mt-1.5",
                "line-clamp-3 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:text-[2rem] lg:leading-tight",
              )}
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
            className="mt-4 flex h-10 min-w-0 w-full max-w-2xl items-stretch overflow-hidden rounded-md border border-border bg-background/90 shadow-sm focus-within:border-primary"
          >
            <span className="grid size-10 shrink-0 place-items-center">
              <Search className="size-3.5 text-muted-foreground" aria-hidden />
            </span>
            <input
              type="search"
              name="search"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder || "Search"}
              className="h-full min-h-0 min-w-0 flex-1 border-0 bg-transparent px-0 py-0 text-sm leading-none text-foreground shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-0"
            />
            <button
              type="submit"
              className="inline-flex h-full shrink-0 items-center bg-primary px-3.5 font-mono text-[11px] font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              aria-label={searchButtonLabel || "Search"}
            >
              {searchButtonLabel || <Search className="size-3.5" aria-hidden />}
            </button>
          </form>

          {chips.length > 0 ? (
            <div className="mt-3 flex max-w-xl flex-wrap gap-1.5">
              {chips.map((cat) => (
                <Link
                  key={cat.categoryId}
                  href={`/batches?category=${cat.categoryId}`}
                  className="inline-flex h-8 shrink-0 items-center whitespace-nowrap rounded-md border border-border bg-background/80 px-2.5 text-[11px] font-medium leading-none text-muted-foreground hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
