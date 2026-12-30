import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { copyMedia, hasCopyActions, HomeActions, HomeHeading, HomeMedia, HomeSection } from "../primitives";

export function HomeAbout({ data, copy }: HomeSectionProps) {
  const about = data.about;
  if (!about) return null;

  const title = copy.title || about.title;
  const description = copy.description || about.subtitle;
  const heading = { ...copy, title, description };
  const media = copyMedia(copy);
  const hasMedia = Boolean(media.image || media.video);
  const blocks = [
    { key: "vision", iconName: about.visionIcon, title: about.visionTitle, text: about.visionText },
    { key: "mission", iconName: about.missionIcon, title: about.missionTitle, text: about.missionText },
  ].filter((block) => block.title || block.text);
  const showActions = hasCopyActions(copy);

  if (!title && !description && !heading.kicker && blocks.length === 0 && !hasMedia && !showActions) return null;

  return (
    <HomeSection
      tone="ink"
      labelledBy={title ? "about-heading" : undefined}
      label={copy.kicker || undefined}
    >
      <HomeHeading id="about-heading" copy={heading} tone="ink" actions={false} />
      {blocks.length > 0 || hasMedia || showActions ? (
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className={cn("flex flex-col gap-10", hasMedia ? "lg:col-span-7" : "lg:col-span-12")} data-reveal>
            {blocks.length > 0 ? (
              <div className={cn("grid gap-x-10 gap-y-10", !hasMedia && "sm:grid-cols-2")}>
                {blocks.map((block) => {
                  const Icon = block.iconName ? getLucideIcon(block.iconName) : null;
                  return (
                    <div key={block.key} className="border-t border-(--h-ink-line) pt-6">
                      {Icon ? <Icon className="mb-4 size-6 text-(--h-accent)" aria-hidden /> : null}
                      {block.title ? <h3 className="h-display text-3xl md:text-4xl">{block.title}</h3> : null}
                      {block.text ? (
                        <p className="mt-3 max-w-xl text-base leading-relaxed text-(--h-on-ink-muted)">
                          {block.text}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
            <HomeActions copy={copy} tone="ink" />
          </div>
          {hasMedia ? (
            <div className="lg:col-span-5" data-reveal>
              <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-(--h-ink-soft)">
                <HomeMedia
                  image={media.image}
                  video={media.video}
                  alt={media.alt}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                />
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </HomeSection>
  );
}
