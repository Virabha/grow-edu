"use client";

import { useRef, type MouseEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { A11y, Autoplay, Keyboard, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { Swiper as SwiperType } from "swiper";
import type { PublicTestimonial } from "@/lib/public-content";
import { TestimonialCard } from "./testimonial-card";

const AUTO_MS = 7000;

const arrowClass =
  "pointer-events-auto inline-flex size-10 items-center justify-center rounded-md border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40";

export function TestimonialsCarousel({ items }: { items: PublicTestimonial[] }) {
  const swiperRef = useRef<SwiperType | null>(null);
  const multiple = items.length > 1;

  const step = (dir: -1 | 1) => (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (dir < 0) swiperRef.current?.slidePrev();
    else swiperRef.current?.slideNext();
  };

  return (
    <div className="relative">
      {multiple ? (
        <div className="mb-3 flex justify-end gap-1.5">
          <button
            type="button"
            aria-label="Previous testimonial"
            className={arrowClass}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={step(-1)}
          >
            <ChevronLeft className="size-5" strokeWidth={2.25} />
          </button>
          <button
            type="button"
            aria-label="Next testimonial"
            className={arrowClass}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={step(1)}
          >
            <ChevronRight className="size-5" strokeWidth={2.25} />
          </button>
        </div>
      ) : null}
      <div data-quote-rail className="quote-rail relative">
        <Swiper
          className="quote-swiper w-full pb-9"
          modules={[A11y, Autoplay, Keyboard, Pagination]}
          onSwiper={(swiper) => {
            swiperRef.current = swiper;
          }}
          slidesPerView={1}
          spaceBetween={8}
          watchOverflow
          loop={items.length > 2}
          speed={520}
          allowTouchMove
          breakpoints={{
            1024: {
              slidesPerView: 2,
              spaceBetween: 8,
            },
          }}
          keyboard={multiple ? { enabled: true, onlyInViewport: true } : false}
          a11y={{
            enabled: true,
            prevSlideMessage: "Previous testimonial",
            nextSlideMessage: "Next testimonial",
          }}
          autoplay={
            multiple
              ? {
                  delay: AUTO_MS,
                  disableOnInteraction: false,
                  pauseOnMouseEnter: true,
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
          {items.map((item) => (
            <SwiperSlide key={item.testimonialId} className="h-auto">
              <TestimonialCard item={item} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
}
