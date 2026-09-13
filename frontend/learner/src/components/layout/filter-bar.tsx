import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  catalogChipScrollerClass,
  catalogPillActiveClass,
  catalogPillIdleClass,
} from "@/components/catalog/catalog-ui";

export function FilterBar({
  leading,
  trailing,
  className,
}: {
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 py-1.5 sm:flex-row sm:items-center sm:gap-2 sm:py-2",
        "[&_input]:h-9 [&_button]:h-9",
        className,
      )}
    >
      {leading ? (
        <div className="flex h-9 min-w-0 items-center overflow-hidden sm:flex-1">
          {leading}
        </div>
      ) : null}
      {trailing ? (
        <div className="flex h-9 min-w-0 flex-wrap items-center gap-1.5 sm:flex-nowrap sm:shrink-0 sm:items-center">
          {trailing}
        </div>
      ) : null}
    </div>
  );
}

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  "aria-label": ariaLabel,
  className,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  "aria-label"?: string;
  className?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(catalogChipScrollerClass, className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={value === option.value ? catalogPillActiveClass : catalogPillIdleClass}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
