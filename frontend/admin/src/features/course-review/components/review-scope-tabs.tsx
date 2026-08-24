"use client";

import { cn } from "@/lib/utils";

export type ReviewScope = "all" | "mine";

const OPTIONS: { value: ReviewScope; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "mine", label: "Assigned to me" },
];

/**
 * Filter control for the review queue. Plain buttons (not Radix Tabs) so we
 * avoid useId hydration mismatches under Next.js 16 / React 19.2.
 */
export function ReviewScopeTabs({
  value,
  onChange,
}: {
  value: ReviewScope;
  onChange: (value: ReviewScope) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Review scope"
      className="inline-flex h-8 items-center justify-center rounded-md bg-muted p-1 text-muted-foreground"
    >
      {OPTIONS.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={selected}
            className={cn(
              "inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-xs font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              selected && "bg-background text-foreground shadow-sm",
            )}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
