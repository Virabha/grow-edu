import { getLucideIcon } from "@/lib/lucide-icons";
import type { AboutValueItem } from "@/lib/cms-content";
import {
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { SectionHeading } from "@/components/landing/section-heading";
import type { PageChrome } from "@/lib/public-content";

function TopicGrid({ items }: { items: AboutValueItem[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const Icon = item.iconName ? getLucideIcon(item.iconName) : null;
        return (
          <div
            key={item.title}
            className="rounded-md border border-border bg-card p-3"
          >
            <div className="flex items-center gap-2">
              {Icon ? (
                <span className="grid size-8 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
                  <Icon className="size-3.5" />
                </span>
              ) : null}
              <h3 className="text-sm font-semibold tracking-tight">{item.title}</h3>
            </div>
            {item.description ? (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function AboutTopics({
  values,
  offerings,
  chrome,
}: {
  values: AboutValueItem[];
  offerings: AboutValueItem[];
  chrome: PageChrome;
}) {
  if (values.length === 0 && offerings.length === 0) return null;

  return (
    <>
      {values.length > 0 ? (
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <SectionHeading
              kicker={chrome.aboutValuesKicker || undefined}
              title={chrome.aboutValuesTitle || undefined}
            />
            <TopicGrid items={values} />
          </div>
        </section>
      ) : null}
      {offerings.length > 0 ? (
        <section className={catalogSectionClass}>
          <div className={catalogContainerClass}>
            <SectionHeading
              kicker={chrome.aboutOfferingsKicker || undefined}
              title={chrome.aboutOfferingsTitle || undefined}
            />
            <TopicGrid items={offerings} />
          </div>
        </section>
      ) : null}
    </>
  );
}
