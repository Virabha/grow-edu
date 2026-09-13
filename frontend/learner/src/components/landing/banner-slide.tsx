"use client";

import { useState } from "react";
import Link from "next/link";
import type { PublicBanner } from "@/lib/public-content";
import { promoImageUrl } from "@/lib/promo-banner";
import {
  catalogBannerCopyClass,
  catalogBannerCtaClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function BannerSlide({
  banner,
  eager,
}: {
  banner: PublicBanner;
  eager?: boolean;
}) {
  const href = banner.ctaLink?.trim() || undefined;
  const title = banner.title.trim();
  const eyebrow = banner.badgeText?.trim() || undefined;
  const subtitle = banner.subtitle?.trim() || undefined;
  const cta = banner.ctaText?.trim() || undefined;
  const src = promoImageUrl(banner.imageUrl?.trim() ?? "");
  const [broken, setBroken] = useState("");
  const media = src && broken !== src ? "photo" : "fallback";

  const toFallback = () => setBroken(src);

  return (
    <article className="relative h-full w-full">
      {media === "photo" && src ? (
        <img
          src={src}
          alt=""
          className="banner-ken absolute inset-0 size-full object-cover object-[72%_22%]"
          loading={eager ? "eager" : "lazy"}
          onError={toFallback}
          onLoad={(event) => {
            const img = event.currentTarget;
            if (img.naturalWidth < 32 || img.naturalHeight < 32) toFallback();
          }}
        />
      ) : (
        <div
          className="absolute inset-0 bg-[#0A0A0A] bg-gradient-to-br from-[#1D4ED8]/45 via-[#0A0A0A] to-[#7C3AED]/35"
          aria-hidden
        />
      )}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0A] from-[18%] via-[#0A0A0A]/72 via-[48%] to-[#0A0A0A]/20 sm:bg-gradient-to-r sm:from-[#0A0A0A] sm:from-[10%] sm:via-[#0A0A0A]/80 sm:via-[44%] sm:to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0A0A0A]/60 to-transparent"
        aria-hidden
      />
      <div className={catalogBannerCopyClass}>
        {eyebrow ? (
          <p className="mb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-white/70">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="line-clamp-2 font-display text-[1.25rem] font-semibold leading-[1.12] tracking-tight text-[#FAFAF8] sm:text-[1.7rem] lg:text-[2.05rem]">
          {href ? (
            <Link href={href} className="text-inherit hover:text-white">
              {title}
            </Link>
          ) : (
            title
          )}
        </h2>
        {subtitle ? (
          <p className="mt-1.5 hidden text-sm leading-snug text-white/80 sm:line-clamp-1 sm:block">
            {subtitle}
          </p>
        ) : null}
        {cta && href ? (
          <Link href={href} className={cn(catalogBannerCtaClass, "relative z-[1]")}>
            {cta}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
