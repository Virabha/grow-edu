import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export function ProfileSheet({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "w-full max-w-3xl divide-y divide-border overflow-hidden rounded-md border border-border bg-card",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function ProfileSheetBlock({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("px-3 py-3 sm:px-4 sm:py-3.5", className)}>
      {children}
    </section>
  );
}

export function StatusChip({
  active,
  children,
}: {
  active?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-tight",
        active
          ? "bg-primary/10 text-primary"
          : "bg-muted text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}
