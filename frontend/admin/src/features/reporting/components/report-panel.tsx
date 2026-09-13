"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ReportPanel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-md border border-border bg-card",
        className,
      )}
    >
      {(title || description || actions) && (
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            {title ? (
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {title}
              </h3>
            ) : null}
            {description ? (
              <p className="text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function ReportFilters({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3 [&>*]:min-w-[9rem]">
      {children}
    </div>
  );
}
