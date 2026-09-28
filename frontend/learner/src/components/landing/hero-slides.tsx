"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Play,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { useCategories } from "@/lib/hooks/use-categories";
import { getLucideIcon } from "@/lib/lucide-icons";
import type { HeroShowcase, HeroSlide } from "@/lib/cms-content";
import { cn } from "@/lib/utils";

const STAT_ICONS = [Users, BookOpen, GraduationCap, Trophy];

function youtubeEmbed(url: string) {
  if (url.includes("watch?v=")) return url.replace("watch?v=", "embed/");
  const short = url.match(/youtu\.be\/([^?]+)/);
  if (short?.[1]) return `https://www.youtube.com/embed/${short[1]}`;
  return url;
}

function Heading({ slide, word }: { slide: HeroSlide; word: string }) {
  if (!slide.heading.includes("{rotate}") || slide.rotatingWords.length === 0) {
    return slide.heading;
  }
  const [before, after] = slide.heading.split("{rotate}");
  return (
    <>
      {before}
      <span className="inline-block font-black text-amber-300">{word}</span>
      {after}
    </>
  );
}

export function HeroSlides({ showcase }: { showcase: HeroShowcase }) {
  const slides = showcase.slides;
  const [slideIdx, setSlideIdx] = useState(0);
  const [wordIdx, setWordIdx] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const { data: categories = [] } = useCategories();
  const slide = slides[slideIdx] ?? slides[0];
  const words = slide?.rotatingWords ?? [];
  const word = words[wordIdx % Math.max(words.length, 1)] ?? "";

  const next = useCallback(() => setSlideIdx((index) => (index + 1) % slides.length), [slides.length]);
  const prev = useCallback(
    () => setSlideIdx((index) => (index - 1 + slides.length) % slides.length),
    [slides.length],
  );

  useEffect(() => setWordIdx(0), [slideIdx]);

  useEffect(() => {
    if (words.length === 0) return;
    const delay = Math.min(2200, Math.floor(5600 / words.length));
    const handle = setInterval(() => setWordIdx((index) => (index + 1) % words.length), delay);
    return () => clearInterval(handle);
  }, [words.length, slideIdx]);

  useEffect(() => {
    if (slides.length < 2) return;
    timer.current = setInterval(next, 6000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [next, slides.length]);

  if (!slide) return null;
  const secondaryHref = slide.secondaryCtaLink || showcase.demoVideoUrl || "";

  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#000052] via-[#000040] to-primary">
      <div className={cn(catalogContainerClass, "relative py-10 sm:py-12 lg:py-14")}>
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="max-w-xl">
            {slide.badge ? (
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold text-white">
                <span className="size-2 rounded-full bg-emerald-400" />
                {slide.badge}
              </div>
            ) : null}
            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl md:text-4xl lg:text-5xl">
              <Heading slide={slide} word={word} />
            </h1>
            {slide.sub ? <p className="mt-4 text-sm leading-relaxed text-white/70 md:text-base">{slide.sub}</p> : null}
            <div className="mt-8 flex flex-wrap gap-3">
              {slide.ctaText ? (
                <Button size="lg" className="gap-2 rounded-xl bg-white font-semibold text-primary hover:bg-white/90" asChild>
                  <Link href={slide.ctaLink || "/batches"}>
                    <BookOpen className="size-4" />
                    {slide.ctaText}
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              ) : null}
              {slide.secondaryCtaText && secondaryHref ? (
                <Button size="lg" variant="outline" className="gap-2 rounded-xl border-white/30 bg-white/10 text-white hover:bg-white/20 hover:text-white" asChild>
                  <a href={secondaryHref} target="_blank" rel="noreferrer">
                    <Play className="size-3 fill-white" />
                    {slide.secondaryCtaText}
                  </a>
                </Button>
              ) : null}
            </div>
            {showcase.stats.length > 0 ? (
              <div className="mt-8 grid grid-cols-4 gap-3">
                {showcase.stats.slice(0, 4).map((stat, index) => {
                  const Icon = STAT_ICONS[index % STAT_ICONS.length] ?? Users;
                  return (
                    <div key={stat.label} className="text-center">
                      <Icon className="mx-auto mb-1.5 size-5 text-amber-300" />
                      <p className="text-base font-black text-white">{stat.value}</p>
                      <p className="text-[11px] text-white/60">{stat.label}</p>
                    </div>
                  );
                })}
              </div>
            ) : null}
            {slides.length > 1 ? (
              <div className="mt-6 flex items-center gap-2">
                <button type="button" onClick={prev} className="flex size-8 items-center justify-center rounded-lg border border-white/25 text-white" aria-label="Previous slide">
                  <ChevronLeft className="size-4" />
                </button>
                {slides.map((item, index) => (
                  <button
                    key={item.heading + index}
                    type="button"
                    onClick={() => setSlideIdx(index)}
                    className={cn("h-1.5 rounded-full", index === slideIdx ? "w-8 bg-white" : "w-1.5 bg-white/30")}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
                <button type="button" onClick={next} className="flex size-8 items-center justify-center rounded-lg border border-white/25 text-white" aria-label="Next slide">
                  <ChevronRight className="size-4" />
                </button>
              </div>
            ) : null}
          </div>
          <SlideAside slide={slide} trendTitle={showcase.trendTitle} trendDetail={showcase.trendDetail} />
        </div>
        {categories.some((category) => !category.parentCategoryId) ? (
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-white/60">Popular:</span>
            {categories
              .filter((category) => !category.parentCategoryId)
              .slice(0, 6)
              .map((category) => (
                <Link
                  key={category.categoryId}
                  href={`/batches?category=${category.categoryId}`}
                  className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/80 hover:bg-white/20"
                >
                  {category.name}
                </Link>
              ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function SlideAside({
  slide,
  trendTitle,
  trendDetail,
}: {
  slide: HeroSlide;
  trendTitle: string;
  trendDetail: string;
}) {
  return (
    <div className="relative hidden lg:block">
      {slide.mediaType === "video" && slide.mediaUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
          <iframe src={youtubeEmbed(slide.mediaUrl)} className="absolute inset-0 size-full border-0" title="Hero video" allowFullScreen />
        </div>
      ) : null}
      {slide.mediaType === "image" && slide.mediaUrl ? (
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
          <img src={slide.mediaUrl} alt="" className="absolute inset-0 size-full object-cover" />
        </div>
      ) : null}
      {slide.mediaType === "cards" ? (
        <div className="space-y-3 rounded-2xl border border-white/20 bg-white/10 p-6">
          {slide.cards.map((card) => {
            const Icon = getLucideIcon(card.iconName);
            return (
              <div key={card.title} className="rounded-xl bg-white px-4 py-3.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-lg" style={{ background: `${slide.accent}18` }}>
                    <Icon className="size-5" style={{ color: slide.accent }} />
                  </span>
                  <p className="text-sm font-bold text-gray-900">{card.title}</p>
                </div>
                {card.tags.length > 0 ? (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {card.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                        style={{ backgroundColor: `${slide.accent}14`, color: slide.accent }}
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
      {trendTitle ? (
        <div className="absolute -bottom-3 -left-3 rounded-xl bg-white px-4 py-2.5 shadow-lg">
          <p className="text-xs font-bold text-gray-900">{trendTitle}</p>
          {trendDetail ? <p className="text-[10px] text-gray-500">{trendDetail}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
