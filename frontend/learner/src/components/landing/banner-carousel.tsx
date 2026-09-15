"use client";

import { useRef, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { A11y, Autoplay, Keyboard, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import { useBanners } from "@/lib/hooks/use-cms";
import type { PublicBanner } from "@/lib/public-content";
import { isUsablePromoBanner } from "@/lib/promo-banner";
import {
  catalogBannerStripClass,
  catalogContainerClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { BannerSlide } from "./banner-slide";
import { SectionHeading } from "./section-heading";
import type { SectionCopy } from "@/lib/home-copy";

const AUTO_MS = 5500;

const arrowClass =
  "pointer-events-auto absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 items-center justify-center rounded-md border border-white/70 bg-[#0A0A0A]/80 text-white shadow-[0_0_0_1px_rgba(10,10,10,0.45)] backdrop-blur-[2px] hover:bg-[#0A0A0A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:flex";

function usableRows(rows: PublicBanner[]) {
  return rows.filter(isUsablePromoBanner);
}

export function BannerCarousel({
  banners = [],
  copy,
}: {
  banners?: PublicBanner[];
  copy?: SectionCopy;
}) {
  const swiperRef = useRef<SwiperType | null>(null);
  const { data: live = [], isLoading } = useBanners(banners.length === 0);
  const rows = usableRows(banners.length > 0 ? banners : live);
  const multiple = rows.length > 1;

  if (banners.length === 0 && isLoading) {
    return (
      <section className={`${catalogContainerClass} py-5`} aria-hidden>
        <div className="mb-3 h-8 animate-pulse rounded-md bg-muted" />
        <div
          data-banner-strip
          className={cn(catalogBannerStripClass, "animate-pulse")}
        />
      </section>
    );
  }

  if (!rows.length) return null;

  const step = (dir: -1 | 1) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (dir < 0) swiperRef.current?.slidePrev();
    else swiperRef.current?.slideNext();
  };

  return (
    <section
      className={`${catalogContainerClass} py-5`}
      aria-labelledby={copy?.title ? "banners-heading" : undefined}
    >
      {copy ? (
        <SectionHeading
          id="banners-heading"
          kicker={copy.kicker || undefined}
          title={copy.title || undefined}
          description={copy.description || undefined}
        />
      ) : null}
      <div data-banner-strip className={catalogBannerStripClass}>
        <Swiper
          className="promo-swiper h-full w-full"
          modules={[A11y, Autoplay, Keyboard, Pagination]}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
            if (multiple) swiper.autoplay?.start();
          }}
          loop={multiple}
          speed={520}
          allowTouchMove
          keyboard={multiple ? { enabled: true, onlyInViewport: true } : false}
          a11y={{
            enabled: true,
            prevSlideMessage: "Previous announcement",
            nextSlideMessage: "Next announcement",
          }}
          autoplay={
            multiple
              ? {
                  delay: AUTO_MS,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: false,
                }
              : false
          }
          pagination={
            multiple
              ? {
                  clickable: true,
                  type: "bullets",
                }
              : false
          }
        >
          {rows.map((banner, slide) => (
            <SwiperSlide key={banner.bannerId} className="h-full">
              <BannerSlide banner={banner} eager={slide <= 1} />
            </SwiperSlide>
          ))}
        </Swiper>
        {multiple ? (
          <>
            <button
              type="button"
              aria-label="Previous announcement"
              className={cn(arrowClass, "left-[14px]")}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={step(-1)}
            >
              <ChevronLeft className="size-5" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              aria-label="Next announcement"
              className={cn(arrowClass, "right-[14px]")}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={step(1)}
            >
              <ChevronRight className="size-5" strokeWidth={2.25} />
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
