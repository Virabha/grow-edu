import type { CSSProperties } from "react";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { CmsTitle } from "@/components/landing/cms-title";
import { getLucideIcon } from "@/lib/lucide-icons";
import type { HomeSectionProps } from "../home-data";
import { copyMedia, HomeHeading, HomeMedia } from "../primitives";
import { ScrollScene } from "../scroll-scene";
import { tileStyle } from "./color-tile";

function indexStyle(index: number, tile?: CSSProperties): CSSProperties {
  return Object.assign<CSSProperties, Record<string, string | number>>({}, { "--i": index, ...tile });
}

const cardClass = "relative h-[22rem] w-[78vw] overflow-hidden rounded-[28px] sm:w-[21rem] lg:h-[min(25rem,48svh)] lg:w-[23rem]";

export function HomeWhy({ data, copy }: HomeSectionProps) {
  if (data.why.length === 0) return null;
  const media = copyMedia(copy);
  const hasMedia = Boolean(media.image || media.video);
  const offset = hasMedia ? 1 : 0;

  return (
    <section
      className="bg-background text-foreground"
      aria-labelledby={copy.title ? "why-heading" : undefined}
      aria-label={copy.title ? undefined : copy.kicker || undefined}
    >
      <ScrollScene
        mode="pin"
        className="h-pan"
        style={Object.assign<CSSProperties, Record<string, number>>({}, { "--n": data.why.length + offset })}
      >
        <div className="h-pan-stage py-16 md:py-20 lg:py-0">
          <div className={catalogContainerClass}>
            <HomeHeading id="why-heading" copy={copy} className="lg:mb-10" />
          </div>
          <ul className="h-pan-track px-4 sm:px-6 lg:gap-5 lg:px-[6vw]">
            {hasMedia ? (
              <li className={cardClass} style={indexStyle(0)}>
                <HomeMedia image={media.image} video={media.video} alt={media.alt} sizes="(min-width: 640px) 23rem, 78vw" />
              </li>
            ) : null}
            {data.why.map((item, index) => {
              const Icon = getLucideIcon(item.iconName);
              return (
                <li key={item.id} style={indexStyle(index + offset, tileStyle(index))} className={cardClass}>
                  <div className="flex h-full flex-col justify-between p-6 md:p-8">
                    <Icon className="size-20 md:size-24" strokeWidth={1.4} aria-hidden />
                    <div>
                      <h3 className="h-display text-[1.75rem] md:text-4xl">
                        <CmsTitle html={item.title} />
                      </h3>
                      {item.description ? <p className="mt-3 line-clamp-4 leading-relaxed">{item.description}</p> : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </ScrollScene>
    </section>
  );
}
