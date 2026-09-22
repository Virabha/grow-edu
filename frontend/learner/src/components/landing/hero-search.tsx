"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, Play, Search } from "lucide-react";
import { useCategories } from "@/lib/hooks/use-categories";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function youtubeEmbed(url: string): string {
  if (url.includes("watch?v=")) return url.replace("watch?v=", "embed/");
  const short = url.match(/youtu\.be\/([^?]+)/);
  if (short?.[1]) return `https://www.youtube.com/embed/${short[1]}`;
  return url;
}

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
  const chips = categories.filter((c) => !c.parentCategoryId).slice(0, 6);

  return (
    <section
      className="relative overflow-hidden bg-gradient-to-br from-primary via-[#1236a8] to-[#0A0A0A]"
      aria-labelledby={headline ? "hero-heading" : undefined}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
        aria-hidden
      />
      <div className="pointer-events-none absolute -top-32 -right-32 size-96 rounded-full bg-white/[0.06]" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -left-16 size-72 rounded-full bg-white/[0.05]" aria-hidden />

      <div className={cn(catalogContainerClass, "relative py-10 sm:py-12 lg:py-14")}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="max-w-xl">
            {kicker ? (
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                <span className="relative flex size-2 shrink-0">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400/70" />
                  <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
                </span>
                {kicker}
              </div>
            ) : null}

            {headline ? (
              <h1
                id="hero-heading"
                className="text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl md:text-4xl lg:text-5xl"
              >
                {headline}
              </h1>
            ) : null}

            {tagline ? (
              <p className="mt-4 text-sm leading-relaxed text-white/70 md:text-base">{tagline}</p>
            ) : null}

            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" className="gap-2 rounded-md bg-white font-semibold text-primary shadow-lg hover:bg-white/90" asChild>
                <Link href="/batches">
                  <BookOpen className="size-4" />
                  Explore Batches
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
              {videoUrl ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="gap-2 rounded-md border-white/30 bg-white/10 font-medium text-white hover:bg-white/20 hover:text-white"
                  asChild
                >
                  <a href={videoUrl} target="_blank" rel="noopener noreferrer">
                    <span className="flex size-6 items-center justify-center rounded-full bg-white/20">
                      <Play className="size-3 fill-white text-white" />
                    </span>
                    Watch Demo
                  </a>
                </Button>
              ) : null}
            </div>

            <form
              action="/batches"
              method="get"
              role="search"
              className="mt-6 flex h-10 w-full max-w-xl overflow-hidden rounded-md border border-white/20 bg-white/10"
            >
              <span className="grid size-10 shrink-0 place-items-center">
                <Search className="size-3.5 text-white/70" aria-hidden />
              </span>
              <input
                type="search"
                name="search"
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder || "Search"}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/50"
              />
              <button
                type="submit"
                className="h-full shrink-0 bg-white px-3.5 font-mono text-[11px] font-medium text-primary hover:bg-white/90"
                aria-label={searchButtonLabel || "Search"}
              >
                {searchButtonLabel || <Search className="size-3.5" aria-hidden />}
              </button>
            </form>
          </div>

          {showMedia ? (
            <div className="relative hidden overflow-hidden rounded-md border border-white/10 shadow-2xl lg:block">
              {useVideo ? (
                <div className="aspect-video">
                  {/\.(mp4|webm|ogg)(\?|$)/i.test(videoUrl) ? (
                    <video
                      src={videoUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      className="absolute inset-0 size-full object-cover"
                    />
                  ) : (
                    <iframe
                      src={youtubeEmbed(videoUrl)}
                      className="absolute inset-0 size-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      title="Demo video"
                    />
                  )}
                </div>
              ) : (
                <div className="aspect-[4/3]">
                  <img src={imageUrl} alt="" className="absolute inset-0 size-full object-cover" />
                </div>
              )}
            </div>
          ) : null}
        </div>

        {chips.length > 0 ? (
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <span className="shrink-0 text-xs font-medium text-white/60">Popular:</span>
            {chips.map((cat) => (
              <Link
                key={cat.categoryId}
                href={`/batches?category=${cat.categoryId}`}
                className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80 backdrop-blur-sm hover:bg-white/20 hover:text-white"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
