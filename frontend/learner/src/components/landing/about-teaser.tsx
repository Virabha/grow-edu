import Link from "next/link";
import { getLucideIcon } from "@/lib/lucide-icons";
import { getAboutTeaser, getHomeSections } from "@/lib/public-content";
import { homeCopy } from "@/lib/home-copy";
import { catalogRailClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { LandingSection } from "./landing-section";
import { CopyHeading } from "./section-heading";

export async function AboutTeaser() {
  const [teaser, sections] = await Promise.all([
    getAboutTeaser(),
    getHomeSections(),
  ]);
  if (!teaser) return null;
  const copy = homeCopy(sections, "about");
  const title = copy.title || teaser.title;
  const description = copy.description || teaser.subtitle;

  const cards = [
    {
      key: "vision",
      iconName: teaser.visionIcon,
      title: teaser.visionTitle,
      text: teaser.visionText,
    },
    {
      key: "mission",
      iconName: teaser.missionIcon,
      title: teaser.missionTitle,
      text: teaser.missionText,
    },
  ].filter((card) => card.title || card.text);

  return (
    <LandingSection
      labelledBy={title ? "about-heading" : undefined}
      className="border-y border-border bg-card"
    >
      <CopyHeading
        id="about-heading"
        copy={{
          ...copy,
          title,
          description,
        }}
      />
      {cards.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {cards.map((card) => {
            const Icon = card.iconName ? getLucideIcon(card.iconName) : null;
            return (
              <div
                key={card.key}
                className={cn(
                  "rounded-md border border-border bg-background p-3",
                  catalogRailClass.neutral,
                )}
              >
                <div className="flex items-center gap-2">
                  {Icon ? (
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                      <Icon className="size-3.5" />
                    </span>
                  ) : null}
                  {card.title ? (
                    <h3 className="text-sm font-semibold tracking-tight">{card.title}</h3>
                  ) : null}
                </div>
                {card.text ? (
                  <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                    {card.text}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      ) : copy.actionHref && copy.actionLabel ? (
        <p className="text-sm">
          <Link href={copy.actionHref} className="font-medium text-primary hover:underline">
            {copy.actionLabel}
          </Link>
        </p>
      ) : null}
    </LandingSection>
  );
}

export { AboutTeaser as AboutTeaserSection };
