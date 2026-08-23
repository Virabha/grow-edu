"use client";

import * as React from "react";
import {
  catalogContainerClass,
  catalogHeaderGapClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

interface PageLayoutProps {
  children: React.ReactNode;
  header: string;
  subtitle?: string;
  description?: string;
  /** Override the body container styling (rarely needed). */
  className?: string;
  /** Override the outer container — pass an empty string to remove all padding. */
  containerClassName?: string;
}

const DEFAULT_CONTAINER = cn(catalogContainerClass, catalogSectionClass);

function PageLayout({
  children,
  header,
  subtitle,
  description,
  className,
  containerClassName,
}: PageLayoutProps) {
  return (
    <div className={cn(containerClassName ?? DEFAULT_CONTAINER)}>
      <header className={cn(catalogHeaderGapClass, "max-w-2xl space-y-1")}>
        {subtitle ? (
          <div className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="inline-block h-px w-8 bg-border" />
            {subtitle}
          </div>
        ) : null}
        <h1 className="font-display text-3xl font-medium leading-[1.05] tracking-tight text-foreground sm:text-4xl">
          {header}
        </h1>
        {description ? (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </header>
      <div className={cn("space-y-4", className)}>{children}</div>
    </div>
  );
}

export { PageLayout };
