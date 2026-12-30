import { Check } from "lucide-react";
import { extraStr, type SectionCopy } from "@/lib/home-copy";
import type { WorkshopCtaBlock } from "@/lib/public-content";
import type { HomeSectionProps } from "../home-data";
import { HomeButton, HomeHeading, HomeImage, HomeSection } from "../primitives";
import { tileStyle } from "./color-tile";

const LEARNER_PHOTO = "/images/landing/hero-student.jpg";
const INSTRUCTOR_PHOTO = "/images/landing/mentor-headline.jpg";

type Panel = {
  kicker: string;
  title: string;
  points: string[];
  cta: string;
  href: string;
  key: string;
  image: string;
};

function WorkshopPanel({ panel, index }: { panel: Panel; index: number }) {
  return (
    <div style={tileStyle(index === 0 ? 4 : 2)} className="h-open flex flex-col overflow-hidden rounded-[28px]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-(--h-blue)">
        <HomeImage src={panel.image} alt="" sizes="(min-width: 1024px) 50vw, 100vw" />
      </div>
      <div className="flex flex-1 flex-col p-6 md:p-10">
        {panel.kicker ? <p className="mb-2 text-sm font-semibold">{panel.kicker}</p> : null}
        {panel.title ? <h3 className="h-display h-poster text-[clamp(2.25rem,4.4vw,4.25rem)]">{panel.title}</h3> : null}
        {panel.points.length > 0 ? (
          <ul className="mt-6 flex flex-col gap-3.5">
            {panel.points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-lg leading-snug font-medium">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-(--h-night) text-white">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden />
                </span>
                {point}
              </li>
            ))}
          </ul>
        ) : null}
        {panel.cta && panel.href ? (
          <div className="mt-auto pt-8">
            <HomeButton href={panel.href} className="bg-(--h-night) text-(--h-on-ink)">{panel.cta}</HomeButton>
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
      image: extraStr(copy, "learnerImageUrl") || LEARNER_PHOTO,
      key: "learner",
    },
    {
      kicker: block.instructorKicker,
      title: block.instructorTitle,
      points: block.instructorPoints,
      cta: block.instructorCtaText,
      href: block.instructorCtaLink,
      image: extraStr(copy, "instructorImageUrl") || INSTRUCTOR_PHOTO,
      key: "instructor",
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
      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        {panels.map((panel, index) => (
          <WorkshopPanel key={panel.key} panel={panel} index={index} />
        ))}
      </div>
    </HomeSection>
  );
}
