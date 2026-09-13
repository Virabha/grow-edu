import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { FilterBar } from "@/components/layout/filter-bar";

interface CatalogToolbarProps {
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function CatalogToolbar({
  leading,
  trailing,
  className,
}: CatalogToolbarProps) {
  return (
    <section
      className={cn(
        "border-b border-border/60 bg-background/95 backdrop-blur",
        className,
      )}
    >
      <div className={catalogContainerClass}>
        <FilterBar leading={leading} trailing={trailing} />
      </div>
    </section>
  );
}
