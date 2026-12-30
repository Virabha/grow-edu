import { getImageProps } from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { parseHeroMedia, parseHeroShowcase } from "@/lib/cms-content";
import { extraStr } from "@/lib/home-copy";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { HomeVideo } from "../home-video";
import { canOptimize } from "../primitives";
import { HeroStage, type HeroPanel } from "./hero-stage";

const DIRECT_VIDEO = /\.(mp4|webm)(\?|$)/i;

const pictureClass = "absolute inset-0 size-full object-cover";

function HeroPicture({ desktop, mobile, alt }: { desktop: string; mobile: string; alt: string }) {
  if (!canOptimize(desktop) || !canOptimize(mobile)) {
    return (
      <picture>
        <source media="(min-width: 1024px)" srcSet={desktop} />
        <img src={mobile} alt={alt} fetchPriority="high" decoding="async" className={pictureClass} />
      </picture>
    );
  }
  const wide = getImageProps({ src: desktop, alt, fill: true, sizes: "64vw" }).props;
  const narrow = getImageProps({ src: mobile, alt, fill: true, sizes: "100vw" }).props;
  return (
    <picture>
      <source media="(min-width: 1024px)" srcSet={wide.srcSet} sizes={wide.sizes} />
      <img
        src={narrow.src}
        srcSet={narrow.srcSet}
        sizes={narrow.sizes}
        alt={alt}
        fetchPriority="high"
        decoding="async"
        className={pictureClass}
      />
    </picture>
  );
}

export function HomeHero({ data, copy }: HomeSectionProps) {
  const showcase = parseHeroShowcase(data.settings.heroConfig);
  const simple = parseHeroMedia(data.settings.heroConfig);
  const general = data.site.settings.general;

  const panels: HeroPanel[] =
    showcase.slides.length > 0
      ? showcase.slides.map((slide) => ({
          badge: slide.badge,
          heading: slide.heading,
          rotatingWords: slide.rotatingWords,
          sub: slide.sub,
          primaryLabel: slide.ctaText,
          primaryHref: slide.ctaLink,
          secondaryLabel: slide.secondaryCtaText,
          secondaryHref: slide.secondaryCtaLink || showcase.demoVideoUrl || "",
          cards: slide.cards,
          image: slide.mediaType === "image" ? slide.mediaUrl : "",
          video: slide.mediaType === "video" && DIRECT_VIDEO.test(slide.mediaUrl) ? slide.mediaUrl : "",
        }))
      : [
          {
            badge: simple.kicker ?? "",
            heading: simple.headline || general.siteName.trim(),
            rotatingWords: [],
            sub: simple.subtitle || general.tagline.trim(),
            primaryLabel: copy.actionLabel,
            primaryHref: copy.actionHref,
            secondaryLabel: extraStr(copy, "secondaryLabel"),
            secondaryHref: extraStr(copy, "secondaryHref") || simple.demoVideoUrl || "",
            cards: [],
            image: simple.heroImageUrl ?? "",
            video:
              simple.mediaType === "video" && simple.demoVideoUrl && DIRECT_VIDEO.test(simple.demoVideoUrl)
                ? simple.demoVideoUrl
                : "",
          },
        ];

  const usable = panels.filter((panel) => panel.heading);
  if (usable.length === 0) return null;

  const first = usable[0];
  const image = extraStr(copy, "imageUrl") || first?.image || "";
  const video = extraStr(copy, "videoUrl") || first?.video || "";
  const mobileImage = extraStr(copy, "mobileImageUrl") || image;
  const alt = extraStr(copy, "mediaAlt");
  const hasMedia = Boolean(image || video);
  const popularLabel = extraStr(copy, "popularLabel");
  const chips = data.categories.filter((category) => !category.parentCategoryId).slice(0, 6);
  const stats = showcase.stats.slice(0, 4);
  const showSearch = showcase.slides.length === 0 && Boolean(simple.searchPlaceholder);

  return (
    <section className="relative isolate overflow-hidden bg-(--h-ink) text-(--h-on-ink)" aria-labelledby="hero-heading">
      {hasMedia ? (
        <div className="h-hero-media relative aspect-[4/5] max-h-[62svh] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:aspect-auto lg:max-h-none lg:w-[64%]">
          {image || mobileImage ? <HeroPicture desktop={image || mobileImage} mobile={mobileImage} alt={alt} /> : null}
          {video ? (
            <HomeVideo
              src={video}
              label={alt}
              hasPoster={Boolean(image || mobileImage)}
              className={mobileImage ? "max-lg:hidden" : undefined}
            />
          ) : null}
          <div
            className="absolute inset-x-0 top-0 -bottom-px bg-gradient-to-t from-(--h-ink) via-(--h-ink)/20 to-transparent lg:bg-none lg:bg-(--h-ink)/25"
            aria-hidden
          />
        </div>
      ) : null}

      <div
        className={cn(
          catalogContainerClass,
          "relative flex flex-col justify-between gap-12 pb-10 lg:min-h-[min(88svh,54rem)] lg:pt-20 lg:pb-12",
          hasMedia ? "-mt-24 pt-0 lg:mt-0" : "pt-14",
        )}
      >
        <HeroStage panels={usable} wide={!hasMedia} />

        <div className="flex flex-col gap-8">
          {showSearch ? (
            <form
              action="/batches"
              method="get"
              role="search"
              className="flex h-14 w-full max-w-xl overflow-hidden rounded-full border border-(--h-ink-line) bg-(--h-on-ink)/5"
            >
              <span className="grid w-12 shrink-0 place-items-center">
                <Search className="size-4 text-(--h-on-ink-muted)" aria-hidden />
              </span>
              <input
                type="search"
                name="search"
                placeholder={simple.searchPlaceholder}
                aria-label={simple.searchPlaceholder}
                className="h-full min-w-0 flex-1 bg-transparent text-sm text-(--h-on-ink) outline-none placeholder:text-(--h-on-ink-muted)"
              />
              {simple.searchButtonLabel ? (
                <button
                  type="submit"
                  className="m-1 shrink-0 rounded-full bg-(--h-on-ink) px-5 text-sm font-semibold text-(--h-ink)"
                >
                  {simple.searchButtonLabel}
                </button>
              ) : null}
            </form>
          ) : null}

          {stats.length > 0 ? (
            <dl className="grid max-w-3xl grid-cols-2 border-t border-(--h-ink-line) sm:grid-cols-4">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="flex flex-col-reverse gap-1 border-b border-(--h-ink-line) py-4 pr-4 sm:border-b-0"
                >
                  <dt className="h-mono text-(--h-on-ink-muted)">{stat.label}</dt>
                  <dd className="h-display text-3xl md:text-4xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {popularLabel ? <span className="h-mono mr-1 text-(--h-on-ink-muted)">{popularLabel}</span> : null}
              {chips.map((category) => (
                <Link
                  key={category.categoryId}
                  href={`/batches?category=${category.categoryId}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-(--h-ink-line) px-4 text-xs font-medium text-(--h-on-ink) transition-colors hover:border-(--h-accent) hover:text-(--h-accent) motion-reduce:transition-none"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
