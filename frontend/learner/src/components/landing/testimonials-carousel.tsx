"use client";

import { A11y, Autoplay } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import type { PublicTestimonial } from "@/lib/public-content";
import { TestimonialCard } from "./testimonial-card";

const AUTO_MS = 4200;

export function TestimonialsCarousel({ items }: { items: PublicTestimonial[] }) {
  const multiple = items.length > 1;

  return (
    <div className="relative">
      <div data-quote-rail className="quote-rail relative">
        <Swiper
          className="quote-swiper w-full"
          modules={[A11y, Autoplay]}
          slidesPerView={1.15}
          spaceBetween={8}
          watchOverflow
          loop={items.length > 3}
          speed={520}
          allowTouchMove
          breakpoints={{
            640: { slidesPerView: 2.15, spaceBetween: 8 },
            1024: { slidesPerView: 3.2, spaceBetween: 10 },
            1280: { slidesPerView: 4, spaceBetween: 10 },
          }}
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
                  pauseOnMouseEnter: false,
                }
              : false
          }
        >
          {items.map((item, index) => (
            <SwiperSlide key={item.testimonialId} className="h-auto">
              <TestimonialCard item={item} index={index} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
}
