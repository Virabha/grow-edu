import { Check } from "lucide-react";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import type { WorkshopCtaBlock } from "@/lib/public-content";
import { cn } from "@/lib/utils";
import type { HomeSectionProps } from "../home-data";
import { HomeButton, HomeHeading, HomeImage, HomeSection } from "../primitives";

type Panel = {
  kicker: string;
  title: string;
  points: string[];
  cta: string;
  href: string;
  image: string;
  ink: boolean;
};

function WorkshopPanel({ panel }: { panel: Panel }) {
  const { ink } = panel;
  return (
    <div
      data-reveal
      className={cn(
        "flex flex-col overflow-hidden rounded-md",
        ink
          ? "bg-(--h-ink) text-(--h-on-ink)"
          : "border border-(--h-line) bg-(--h-tint) text-foreground",
      )}
    >
      {panel.image ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden">
          <HomeImage src={panel.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6 md:p-10">
        {panel.kicker ? (
          <p className={cn("h-mono", ink ? "text-(--h-accent)" : "text-primary")}>{panel.kicker}</p>
        ) : null}
        {panel.title ? <h3 className="h-display mt-4 text-3xl md:text-4xl">{panel.title}</h3> : null}
        {panel.points.length > 0 ? (
          <ul
            className={cn(
              "mt-6 divide-y border-y",
              ink ? "divide-(--h-ink-line) border-(--h-ink-line)" : "divide-(--h-line) border-(--h-line)",
            )}
          >
            {panel.points.map((point) => (
              <li
                key={point}
                className={cn(
                  "flex items-start gap-3 py-3 text-sm leading-relaxed md:text-base",
                  ink ? "text-(--h-on-ink-muted)" : "text-muted-foreground",
                )}
              >
                <Check
                  className={cn("mt-1 size-4 shrink-0", ink ? "text-(--h-accent)" : "text-primary")}
                  aria-hidden
                />
                {point}
              </li>
            ))}
          </ul>
        ) : null}
        {panel.cta && panel.href ? (
          <div className="mt-auto pt-8">
            <HomeButton href={panel.href} tone={ink ? "ink" : "paper"}>
              {panel.cta}
            </HomeButton>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function headingCopy(block: WorkshopCtaBlock): SectionCopy {
  return {
    kicker: block.headingKicker,
    title: block.heading,
    description: block.subheading,
    actionLabel: "",
    actionHref: "",
    extra: {},
    raw: {},
  };
}

export function HomeWorkshop({ data, copy }: HomeSectionProps) {
  const block = data.workshop;
  if (!block) return null;

  const panels: Panel[] = [
    {
      kicker: block.learnerKicker,
      title: block.learnerTitle,
      points: block.learnerPoints,
      cta: block.learnerCtaText,
      href: block.learnerCtaLink,
      image: extraStr(copy, "learnerImageUrl"),
      ink: false,
    },
    {
      kicker: block.instructorKicker,
      title: block.instructorTitle,
      points: block.instructorPoints,
      cta: block.instructorCtaText,
      href: block.instructorCtaLink,
      image: extraStr(copy, "instructorImageUrl"),
      ink: true,
    },
  ].filter((panel) => panel.points.length > 0 || panel.title || panel.cta);
  if (panels.length === 0) return null;

  return (
    <HomeSection
      tone="paper"
      labelledBy={block.heading ? "workshop-heading" : undefined}
      label="Workshops"
    >
      <HomeHeading id="workshop-heading" copy={headingCopy(block)} tone="paper" />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {panels.map((panel) => (
          <WorkshopPanel key={panel.ink ? "instructor" : "learner"} panel={panel} />
        ))}
      </div>
    </HomeSection>
  );
}
