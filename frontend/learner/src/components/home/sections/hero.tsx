import type { CSSProperties } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { parseHeroMedia, parseHeroShowcase } from "@/lib/cms-content";
import { cn } from "@/lib/utils";
import { extraStr, featuredCourses, homeCopy } from "@/lib/home-copy";
import { CourseCover, SubjectArt, type SubjectKind } from "../course-cover";
import { DeliveryBadge } from "../delivery-badge";
import type { HomeData, HomeSectionProps } from "../home-data";
import { HomeVideo } from "../home-video";
import { canOptimize } from "../media-url";
import { ScrollScene } from "../scroll-scene";
import { HeroStage, type HeroPanel } from "./hero-stage";

const STUDENT_CUTOUT = "/images/landing/student-cutout.webp";
const COURSE_LIMIT = 4;

const ORBIT: { kind: SubjectKind; x: number; y: number; size: number; depth: number; spin: number; phone?: boolean }[] = [
  { kind: "cap", x: 63, y: 15, size: 13, depth: 1.5, spin: -16, phone: true },
  { kind: "orbit", x: 91, y: 35, size: 12, depth: 1.1, spin: 22, phone: true },
  { kind: "spark", x: 56, y: 47, size: 8, depth: 0.8, spin: -24, phone: true },
  { kind: "bars", x: 92, y: 65, size: 13, depth: 1.7, spin: 14 },
  { kind: "talk", x: 95, y: 10, size: 7, depth: 0.7, spin: 18 },
  { kind: "book", x: 59, y: 78, size: 15, depth: 2.1, spin: -12, phone: true },
  { kind: "lock", x: 97, y: 88, size: 9, depth: 1.4, spin: 26 },
];

function orbitStyle({ x, y, size, depth, spin }: (typeof ORBIT)[number], index: number): CSSProperties {
  return Object.assign<CSSProperties, Record<string, string | number>>(
    {},
    { "--x": x, "--y": y, "--size": size, "--depth": depth, "--spin": `${spin}deg`, "--i": index },
  );
}
const DELIVERY_ORDER = ["LIVE", "HYBRID", "RECORDED"];

const DIRECT_VIDEO = /\.(mp4|webm)(\?|$)/i;

const pictureClass = "absolute inset-0 size-full object-cover object-top";

function HeroPicture({ desktop, mobile, alt }: { desktop: string; mobile: string; alt: string }) {
  if (!canOptimize(desktop) || !canOptimize(mobile)) {
    return (
      <picture>
        <source media="(min-width: 1024px)" srcSet={desktop} />
        <img src={mobile} alt={alt} fetchPriority="high" decoding="async" className={pictureClass} />
      </picture>
    );
  }
  const wide = getImageProps({ src: desktop, alt, fill: true, sizes: "42vw" }).props;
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

type HeroCourse = { slug: string; title: string; deliveryMode: string };

function heroCourses(data: HomeData): HeroCourse[] {
  const picks = featuredCourses(homeCopy(data.sections, "courses"));
  if (picks.length > 0) return picks.slice(0, COURSE_LIMIT);
  const batches: HeroCourse[] = data.batches?.data ?? [];
  const varied = DELIVERY_ORDER.flatMap((mode) => batches.find((batch) => batch.deliveryMode === mode) ?? []);
  const rest = batches.filter((batch) => !varied.includes(batch));
  return [...varied, ...rest].slice(0, COURSE_LIMIT);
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
  const popularLabel = extraStr(copy, "popularLabel");
  const chips = popularLabel
    ? data.categories.filter((category) => !category.parentCategoryId).slice(0, 6)
    : [];
  const stats = showcase.stats.slice(0, 4);
  const showSearch = showcase.slides.length === 0 && Boolean(simple.searchPlaceholder);
  const courses = heroCourses(data);

  return (
    <ScrollScene mode="pin" pointer className="h-hero bg-(--h-blue) text-white">
      <section className="h-hero-stage" aria-labelledby="hero-heading">
        <div className="h-hero-glow" aria-hidden />

        <div className="h-hero-copy">
          <HeroStage panels={usable} />

          {showSearch ? (
            <form
              action="/batches"
              method="get"
              role="search"
              className="flex h-15 w-full max-w-lg items-center rounded-2xl bg-white p-1.5 text-[#0b1220]"
            >
              <Search className="ml-3 size-5 shrink-0 text-[#51607a]" aria-hidden />
              <input
                type="search"
                name="search"
                placeholder={simple.searchPlaceholder}
                aria-label={simple.searchPlaceholder}
                className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-[#51607a]"
              />
              {simple.searchButtonLabel ? (
                <button
                  type="submit"
                  className="h-full shrink-0 rounded-xl bg-[#0b1220] px-5 text-sm font-semibold text-white outline-none hover:bg-(--h-blue) focus-visible:ring-2 focus-visible:ring-(--h-accent)"
                >
                  {simple.searchButtonLabel}
                </button>
              ) : null}
            </form>
          ) : null}

          {stats.length > 0 ? (
            <dl className="flex flex-wrap gap-x-8 gap-y-4">
              {stats.map((stat) => (
                <div key={stat.label} className="flex flex-col-reverse">
                  <dt className="text-sm text-white/80">{stat.label}</dt>
                  <dd className="h-display text-3xl">{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {chips.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm text-white/80">{popularLabel}</span>
              {chips.map((category) => (
                <Link
                  key={category.categoryId}
                  href={`/batches?category=${category.categoryId}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-white/15 px-4 text-sm font-medium outline-none transition-colors hover:bg-white hover:text-[#0b1220] focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        <div className="h-hero-figure">
          {image || video ? (
            <div className="relative mx-auto aspect-[4/5] h-full max-w-full overflow-hidden rounded-t-[28px]">
              {image ? <HeroPicture desktop={image} mobile={mobileImage} alt={alt} /> : null}
              {video ? (
                <HomeVideo src={video} label={alt} hasPoster={Boolean(image)} className={image ? "max-lg:hidden" : undefined} />
              ) : null}
            </div>
          ) : (
            <Image
              src={STUDENT_CUTOUT}
              alt={alt}
              width={660}
              height={1096}
              priority
              sizes="(min-width: 1024px) 40vw, 70vw"
              className="mx-auto h-full w-auto max-w-none"
            />
          )}
        </div>

        <div aria-hidden>
          {ORBIT.map((item, index) => (
            <div key={item.kind} style={orbitStyle(item, index)} className={cn("h-orbit", !item.phone && "max-lg:hidden")}>
              <SubjectArt kind={item.kind} sizes="(min-width: 1024px) 15vw, 24vw" className="h-orbit-art h-auto w-full" />
            </div>
          ))}
        </div>

        {courses.length > 0 ? (
          <ul className="h-burst">
            {courses.map((batch, index) => (
              <li
                key={batch.slug}
                style={Object.assign<CSSProperties, Record<string, number>>(
                  {},
                  { "--i": index, "--from": (courses.length - 1) / 2 - index },
                )}
              >
                <Link
                  href={batch.deliveryMode === "RECORDED" ? `/courses/${batch.slug}` : `/batches/${batch.slug}`}
                  className="group flex h-full items-center gap-3 overflow-hidden rounded-[18px] bg-white p-2 text-[#0b1220] shadow-[0_24px_50px_-18px_rgb(5_12_40/0.6)] outline-none focus-visible:ring-4 focus-visible:ring-(--h-accent) lg:flex-col lg:items-stretch lg:gap-0 lg:p-2.5"
                >
                  <CourseCover
                    title={batch.title}
                    artSizes="(min-width: 1024px) 16vw, 72px"
                    className="size-18 rounded-[12px] lg:aspect-[4/3] lg:size-auto lg:w-full"
                  />
                  <span className="flex min-w-0 flex-1 flex-col items-start gap-1.5 lg:justify-between lg:gap-3 lg:p-2.5">
                    <span className="line-clamp-2 text-[0.9375rem] leading-snug font-semibold lg:text-base">{batch.title}</span>
                    <DeliveryBadge mode={batch.deliveryMode} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </ScrollScene>
  );
}
