import Link from "next/link";
import { isUsablePromoBanner, promoImageUrl } from "@/lib/promo-banner";
import type { PublicBanner } from "@/lib/public-content";
import type { HomeSectionProps } from "../home-data";
import { HomeButton, HomeHeading, HomeImage, HomeSection } from "../primitives";
import { BannersRail } from "./banners-client";

function BannerSlide({ banner }: { banner: PublicBanner }) {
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

  return (
    <article className="relative flex aspect-[4/3] w-[88%] flex-col justify-end rounded-md bg-(--h-ink-soft) text-(--h-on-ink) md:aspect-[21/9] lg:w-[70%]">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden>
        {image ? (
          <HomeImage src={image} alt="" sizes="(min-width: 1024px) 70vw, 88vw" />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-(--h-ink) via-(--h-ink)/55 to-(--h-ink)/10 md:bg-gradient-to-r md:via-(--h-ink)/70 md:to-transparent" />
      </div>
      <div className="relative flex max-w-2xl flex-col items-start gap-3 p-5 md:p-10">
        {badge ? (
          <p className="h-mono inline-flex items-center gap-2.5 text-(--h-on-ink-muted)">
            <span className="size-1.5 rounded-full bg-(--h-accent)" aria-hidden />
            {badge}
          </p>
        ) : null}
        <h3 className="h-display text-3xl md:text-5xl">
          {href ? (
            <Link href={href} className="transition-colors hover:text-(--h-accent) motion-reduce:transition-none">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {subtitle ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-(--h-on-ink-muted) md:text-base">{subtitle}</p>
        ) : null}
        {hasPrimary || hasSecondary ? (
          <div className="mt-2 flex flex-wrap items-center gap-3">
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
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "banners-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <HomeHeading id="banners-heading" copy={copy} />
      <div data-reveal>
        <BannersRail controls={banners.length > 1}>
          {banners.map((banner) => (
            <BannerSlide key={banner.bannerId} banner={banner} />
          ))}
        </BannersRail>
      </div>
    </HomeSection>
  );
}
