import { MarketingSection } from "@/components/landing/marketing-section";
import type { AboutVisionCard } from "@/lib/cms-content";
import { getLucideIcon } from "@/lib/lucide-icons";
import { tileStyle } from "@/components/home/sections/color-tile";
import { cn } from "@/lib/utils";

const ORDER = ["vision", "mission"];

function rank(card: AboutVisionCard): number {
  const index = ORDER.indexOf(card.key);
  return index === -1 ? ORDER.length : index;
}

export function AboutCharter({ cards }: { cards: AboutVisionCard[] }) {
  if (cards.length === 0) return null;
  const ordered = [...cards].sort((a, b) => rank(a) - rank(b));

  return (
    <MarketingSection id="about-charter" className="scroll-mt-32">
      <div className={cn("grid gap-3 md:gap-4", ordered.length > 1 && "md:grid-cols-2")}>
        {ordered.map((card, index) => {
          const Icon = card.iconName ? getLucideIcon(card.iconName) : null;
          return (
            <article key={card.key} style={tileStyle(index + 3)} className="rounded-[22px] p-6 md:p-8">
              {Icon ? <Icon className="mb-4 size-10" strokeWidth={1.6} aria-hidden /> : null}
              {card.title ? <h2 className="h-display text-2xl md:text-4xl">{card.title}</h2> : null}
              {card.text ? <p className="mt-3 text-lg leading-relaxed font-medium">{card.text}</p> : null}
            </article>
          );
        })}
      </div>
    </MarketingSection>
  );
}
