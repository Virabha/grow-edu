import type { CSSProperties } from "react";
import Link from "next/link";
import { isUsablePromoBanner, promoImageUrl } from "@/lib/promo-banner";
import type { PublicBanner } from "@/lib/public-content";
import { SubjectArt, type SubjectKind } from "../course-cover";
import type { HomeSectionProps } from "../home-data";
import { canOptimize } from "../media-url";
import { HomeButton, HomeHeading, HomeSection } from "../primitives";
import { QuietImage } from "../quiet-image";

const LOOKS: { kind: SubjectKind; background: string; color: string }[] = [
  { kind: "cap", background: "var(--h-violet)", color: "var(--h-on-ink)" },
  { kind: "laptop", background: "var(--h-night)", color: "var(--h-on-ink)" },
  { kind: "spark", background: "var(--h-green)", color: "var(--h-on-ink)" },
  { kind: "bars", background: "var(--h-blue)", color: "var(--h-on-ink)" },
];

function BannerPanel({ banner, index }: { banner: PublicBanner; index: number }) {
  const title = banner.title.trim();
  const href = banner.ctaLink?.trim() ?? "";
  const badge = banner.badgeText?.trim() ?? "";
  const subtitle = banner.subtitle?.trim() ?? "";
  const ctaText = banner.ctaText?.trim() ?? "";
  const secondaryText = banner.secondaryCtaText?.trim() ?? "";
  const secondaryHref = banner.secondaryCtaLink?.trim() ?? "";
  const image = promoImageUrl(banner.imageUrl?.trim() ?? "");
  const hasPrimary = Boolean(ctaText && href);
  const hasSecondary = Boolean(secondaryText && secondaryHref);
  const { kind, ...tone } = LOOKS[index % LOOKS.length] ?? {};

  return (
    <article
      style={Object.assign<CSSProperties, Record<string, string | number>>({}, { "--i": index, ...tone })}
      className="isolate flex min-h-[32rem] flex-col justify-end overflow-hidden rounded-[28px] p-6 md:min-h-[min(64svh,36rem)] md:p-14"
    >
      {kind ? (
        <SubjectArt
          kind={kind}
          sizes="(min-width: 768px) 38vw, 60vw"
          className="h-drift absolute -top-4 -right-6 -z-10 h-auto w-48 md:top-[6%] md:right-[3%] md:w-[min(38vw,33rem)]"
        />
      ) : null}
      {image ? (
        <QuietImage
          src={image}
          sizes="(min-width: 1024px) 50vw, 88vw"
          optimized={canOptimize(image)}
          className="absolute inset-0 -z-10 size-full object-cover"
          overlayClassName="absolute inset-0 -z-10 bg-gradient-to-t from-(--h-night) via-(--h-night)/65 to-(--h-night)/10"
        />
      ) : null}
      <div className="flex max-w-3xl flex-col items-start gap-4">
        {badge ? <p className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-(--h-night)">{badge}</p> : null}
        <h3 className="h-display h-poster text-[clamp(2.25rem,5.6vw,5.25rem)]">
          {href ? (
            <Link href={href} className="hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {subtitle ? <p className="line-clamp-2 max-w-xl text-base leading-relaxed opacity-90 md:text-xl">{subtitle}</p> : null}
        {hasPrimary || hasSecondary ? (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {hasPrimary ? (
              <HomeButton href={href} tone="ink">
                {ctaText}
              </HomeButton>
            ) : null}
            {hasSecondary ? (
              <HomeButton href={secondaryHref} tone="ink" variant="outline">
                {secondaryText}
              </HomeButton>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function HomeBanners({ data, copy }: HomeSectionProps) {
  const banners = data.banners.filter(isUsablePromoBanner);
  if (banners.length === 0) return null;

  return (
    <HomeSection labelledBy={copy.title ? "banners-heading" : undefined} label={copy.kicker || undefined}>
      <HomeHeading id="banners-heading" copy={copy} />
      <div className="h-stack flex flex-col gap-5">
        {banners.map((banner, index) => (
          <BannerPanel key={banner.bannerId} banner={banner} index={index} />
        ))}
      </div>
    </HomeSection>
  );
}
