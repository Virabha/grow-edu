"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useCategories } from "@/lib/hooks/use-categories";
import { useSiteSettings } from "@/lib/hooks/use-cms";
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

const HERO_FALLBACK = "/images/landing/hero-student.jpg";

type HeroMedia = {
  heroImageUrl?: string;
  demoVideoUrl?: string;
  mediaType?: "image" | "video";
  headline?: string;
  subtitle?: string;
};

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function asHeroMedia(value: unknown): HeroMedia | undefined {
  const rec = asRecord(value);
  if (!rec) return undefined;
  return {
    heroImageUrl:
      typeof rec.heroImageUrl === "string" ? rec.heroImageUrl : undefined,
    demoVideoUrl:
      typeof rec.demoVideoUrl === "string" ? rec.demoVideoUrl : undefined,
    mediaType:
      rec.mediaType === "video"
        ? "video"
        : rec.mediaType === "image"
          ? "image"
          : undefined,
    headline: typeof rec.headline === "string" ? rec.headline : undefined,
    subtitle: typeof rec.subtitle === "string" ? rec.subtitle : undefined,
  };
}

function HeroPhoto({ src, alt }: { src: string; alt: string }) {
  const [current, setCurrent] = useState(src);

  useEffect(() => {
    setCurrent(src);
  }, [src]);

  return (
    <img
      src={current}
      alt={alt}
      className="absolute inset-0 size-full object-cover"
      loading="eager"
      fetchPriority="high"
      onError={() => {
        if (current !== HERO_FALLBACK) setCurrent(HERO_FALLBACK);
      }}
    />
  );
}

export function HeroSection() {
  const { data: settings } = useSiteSettings();
  const { data: categories = [] } = useCategories();

  const hero = asHeroMedia(settings?.heroConfig);
  const general = asRecord(settings?.general);
  const tagline =
    (typeof general?.tagline === "string" && general.tagline.trim()) ||
    hero?.subtitle?.trim() ||
    "Find a live batch, a recorded course, or a coding test and enroll.";
  const headline =
    hero?.headline?.trim() || "Live batches, career courses, coding tests.";

  const videoUrl = hero?.demoVideoUrl?.trim() || "";
  const imageUrl = hero?.heroImageUrl?.trim() || HERO_FALLBACK;
  const useVideo = hero?.mediaType === "video" && Boolean(videoUrl);
  const chips = categories.filter((c) => !c.parentCategoryId).slice(0, 8);

  return (
    <section
      className="border-b border-border bg-card"
      aria-labelledby="hero-heading"
    >
      <div
        className={cn(
          catalogContainerClass,
          "grid items-center gap-5 py-5 max-lg:landscape:grid-cols-2 max-lg:landscape:gap-4 max-lg:landscape:py-3 lg:grid-cols-2 lg:gap-8 lg:py-8",
        )}
      >
        <div className="min-w-0">
          <h1
            id="hero-heading"
            className="line-clamp-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            {headline}
          </h1>
          <p className="mt-2 line-clamp-2 max-w-xl text-sm text-foreground/80">
            {tagline}
          </p>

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
              placeholder="Search batches, courses, tests…"
              aria-label="Search batches, courses, and tests"
              className={cn(catalogSearchInputClass, "min-w-0 outline-none")}
            />
            <button type="submit" className={catalogSearchSubmitClass}>
              Search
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
            <HeroPhoto src={imageUrl} alt="" />
          )}
        </div>
      </div>
    </section>
  );
}
