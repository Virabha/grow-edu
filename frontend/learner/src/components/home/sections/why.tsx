import { CmsTitle } from "@/components/landing/cms-title";
import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { copyMedia, HomeHeading, HomeMedia, HomeSection } from "../primitives";

export function HomeWhy({ data, copy }: HomeSectionProps) {
  if (data.why.length === 0) return null;
  const media = copyMedia(copy);
  const hasMedia = Boolean(media.image || media.video);

  return (
    <HomeSection
      tone="paper"
      labelledBy={copy.title ? "why-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <div className={cn(hasMedia && "lg:grid lg:grid-cols-12 lg:gap-16")}>
        {hasMedia ? (
          <div className="mb-12 lg:col-span-5 lg:mb-0 lg:sticky lg:top-24 lg:self-start">
            <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-(--h-tint)">
              <HomeMedia
                image={media.image}
                video={media.video}
                alt={media.alt}
                sizes="(min-width: 1024px) 40vw, 100vw"
              />
            </div>
          </div>
        ) : null}
        <div className={cn(hasMedia && "lg:col-span-7")}>
          <HomeHeading id="why-heading" copy={copy} />
          <ol
            className={cn("grid gap-x-12", hasMedia ? "border-b border-(--h-line)" : "md:grid-cols-2")}
            data-reveal
          >
            {data.why.map((item, index) => {
              const Icon = getLucideIcon(item.iconName);
              return (
                <li
                  key={item.id}
                  className="grid grid-cols-[3rem_1fr] gap-x-4 border-t border-(--h-line) py-7"
                >
                  <span className="h-mono pt-1.5 text-primary">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <div className="flex items-center gap-3">
                      <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                      <h3 className="text-xl font-semibold">
                        <CmsTitle html={item.title} />
                      </h3>
                    </div>
                    {item.description ? (
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{item.description}</p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </HomeSection>
  );
}
