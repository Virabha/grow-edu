import type { LucideIcon } from "lucide-react";
import { MarketingSection } from "@/components/landing/marketing-section";
import { tileStyle } from "@/components/home/sections/color-tile";

export type MarketingBriefItem = {
  title?: string;
  body?: string;
  icon?: LucideIcon;
};

export function MarketingBriefGrid({
  eyebrow,
  title,
  description,
  items,
  className,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  items: MarketingBriefItem[];
  className?: string;
  id?: string;
}) {
  return (
    <MarketingSection
      id={id}
      eyebrow={eyebrow}
      title={title}
      description={description}
      className={className}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <li key={`${item.title}-${index}`} className="flex gap-4 rounded-[18px] border border-border bg-card p-5">
              {Icon ? (
                <span style={tileStyle(index)} className="grid size-12 shrink-0 place-items-center rounded-[14px]">
                  <Icon className="size-6" aria-hidden />
                </span>
              ) : null}
              <div>
                {item.title ? <h3 className="text-lg font-semibold text-foreground">{item.title}</h3> : null}
                {item.body ? <p className="mt-1 leading-relaxed text-muted-foreground">{item.body}</p> : null}
              </div>
            </li>
          );
        })}
      </ul>
    </MarketingSection>
  );
}
