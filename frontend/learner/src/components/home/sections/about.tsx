import type { CSSProperties } from "react";
import { getLucideIcon } from "@/lib/lucide-icons";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { copyMedia, HomeActions, hasCopyActions, HomeHeading, HomeMedia, HomeSection } from "../primitives";
import { ScrollScene } from "../scroll-scene";

export function HomeAbout({ data, copy }: HomeSectionProps) {
  const about = data.about;
  if (!about) return null;

  const title = copy.title || about.title;
  const description = copy.description || about.subtitle;
  const heading = { ...copy, title, description: "" };
  const words = description.split(/\s+/).filter(Boolean);
  const media = copyMedia(copy);
  const hasMedia = Boolean(media.image || media.video);
  const blocks = [
    { key: "vision", iconName: about.visionIcon, title: about.visionTitle, text: about.visionText },
    { key: "mission", iconName: about.missionIcon, title: about.missionTitle, text: about.missionText },
  ].filter((block) => block.title || block.text);

  if (!title && !description && !heading.kicker && blocks.length === 0 && !hasMedia && !hasCopyActions(copy)) return null;

  return (
    <HomeSection tone="ink" labelledBy={title ? "about-heading" : undefined} label={copy.kicker || undefined}>
      <HomeHeading id="about-heading" copy={heading} tone="ink" actions={false} />
      {words.length > 0 ? (
        <ScrollScene>
          <p
            className="h-display max-w-6xl text-[clamp(1.875rem,4.6vw,4.25rem)]"
            style={Object.assign<CSSProperties, Record<string, number>>({}, { "--n": words.length })}
          >
            {words.map((word, index) => (
              <span
                key={index}
                className="h-lit"
                style={Object.assign<CSSProperties, Record<string, number>>({}, { "--i": index })}
              >
                {word}{" "}
              </span>
            ))}
          </p>
        </ScrollScene>
      ) : null}
      <HomeActions copy={copy} tone="ink" className="mt-10" />
      {hasMedia ? (
        <div className="h-open relative mt-14 aspect-video overflow-hidden rounded-[28px]">
          <HomeMedia image={media.image} video={media.video} alt={media.alt} sizes="100vw" />
        </div>
      ) : null}
      {blocks.length > 0 ? (
        <div className={cn("mt-16 grid gap-10 md:mt-24 md:gap-16", blocks.length > 1 && "md:grid-cols-2")}>
          {blocks.map((block) => {
            const Icon = block.iconName ? getLucideIcon(block.iconName) : null;
            return (
              <div key={block.key} data-reveal className="border-t-4 border-(--h-accent) pt-6">
                {Icon ? <Icon className="mb-5 size-12 text-(--h-accent)" strokeWidth={1.5} aria-hidden /> : null}
                {block.title ? <h3 className="h-display text-3xl md:text-5xl">{block.title}</h3> : null}
                {block.text ? (
                  <p className="mt-4 max-w-xl text-lg leading-relaxed text-(--h-on-ink-muted)">{block.text}</p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : null}
    </HomeSection>
  );
}
