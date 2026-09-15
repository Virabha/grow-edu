import { getLucideIcon } from "@/lib/lucide-icons";
import type { PublicWhyItem } from "@/lib/public-content";
import { catalogRailClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";
import { CmsTitle } from "./cms-title";

export function WhyFeatures({ items }: { items: PublicWhyItem[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => {
        const Icon = getLucideIcon(item.iconName);
        return (
          <li
            key={item.id}
            className={cn(
              "flex gap-3 rounded-md border border-border bg-card p-3",
              catalogRailClass.batch,
            )}
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-md border border-border bg-muted/50 text-primary">
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                <CmsTitle html={item.title} />
              </h3>
              {item.description ? (
                <p className="mt-0.5 text-sm leading-snug text-muted-foreground">
                  {item.description}
                </p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
