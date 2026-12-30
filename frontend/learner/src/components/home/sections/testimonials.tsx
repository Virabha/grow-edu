import { letterMark } from "@/components/catalog/letter-mark";
import { SecureImage } from "@/components/ui/secure-image";
import type { HomeSectionProps } from "../home-data";
import { HomeHeading, HomeSection } from "../primitives";
import { Rail } from "../rail";
import { tileStyle } from "./color-tile";

export function HomeTestimonials({ data, copy }: HomeSectionProps) {
  if (data.testimonials.length === 0) return null;

  return (
    <HomeSection
      tone="tint"
      labelledBy={copy.title ? "testimonials-heading" : undefined}
      label="Testimonials"
    >
      <HomeHeading id="testimonials-heading" copy={copy} tone="tint" />
      <Rail controls={data.testimonials.length > 1}>
        {data.testimonials.map((item, index) => {
          const credit = [item.role, item.company].filter(Boolean).join(" · ");
          const course = item.course?.trim() ?? "";
          return (
            <figure
              key={item.testimonialId}
              className="flex w-[88%] flex-col justify-between gap-10 rounded-[28px] p-7 sm:w-[34rem] md:p-10"
              style={tileStyle(index)}
            >
              <blockquote className="text-2xl leading-snug font-semibold tracking-tight md:text-[2rem]">“{item.text}”</blockquote>
              <figcaption className="flex items-center gap-3">
                {item.avatarUrl ? (
                  <SecureImage
                    src={item.avatarUrl}
                    alt=""
                    fallbackInitials={letterMark(item.name)}
                    className="size-12 shrink-0 rounded-full"
                  />
                ) : (
                  <span
                    className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-sm font-bold text-(--h-night)"
                    aria-hidden
                  >
                    {letterMark(item.name)}
                  </span>
                )}
                <div className="min-w-0 text-sm">
                  <p className="text-base font-semibold">{item.name}</p>
                  {credit ? <p className="opacity-85">{credit}</p> : null}
                  {course ? <p className="mt-0.5 font-semibold">{course}</p> : null}
                </div>
              </figcaption>
            </figure>
          );
        })}
      </Rail>
    </HomeSection>
  );
}
