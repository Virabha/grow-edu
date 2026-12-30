"use client";

import { useRef } from "react";
import { letterMark } from "@/components/catalog/letter-mark";
import { SecureImage } from "@/components/ui/secure-image";
import type { PublicTestimonial } from "@/lib/public-content";
import { RailButtons } from "./courses-client";

export function TestimonialsClient({ items }: { items: PublicTestimonial[] }) {
  const railRef = useRef<HTMLDivElement>(null);

  return (
    <div data-reveal>
      <div ref={railRef} className="h-rail pb-2">
        {items.map((item) => {
          const credit = [item.role, item.company].filter(Boolean).join(" · ");
          const course = item.course?.trim() ?? "";
          return (
            <figure
              key={item.testimonialId}
              className="flex w-[86vw] flex-col justify-between gap-8 border-t border-(--h-line) pt-6 sm:w-[32rem]"
            >
              <blockquote className="h-display line-clamp-8 text-2xl md:text-3xl">
                “{item.text}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                {item.avatarUrl ? (
                  <SecureImage
                    src={item.avatarUrl}
                    alt=""
                    fallbackInitials={letterMark(item.name)}
                    className="size-12 shrink-0 rounded-full"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="font-semibold">{item.name}</p>
                  {credit ? <p className="text-sm text-muted-foreground">{credit}</p> : null}
                  {course ? <p className="h-mono mt-1 text-muted-foreground">{course}</p> : null}
                </div>
              </figcaption>
            </figure>
          );
        })}
      </div>
      {items.length > 1 ? <RailButtons railRef={railRef} className="mt-6 justify-end" /> : null}
    </div>
  );
}
