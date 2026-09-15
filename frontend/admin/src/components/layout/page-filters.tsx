"use client";

import {
  Children,
  ReactNode,
  useSyncExternalStore,
} from "react";
import { ListFilter, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const LG_QUERY = "(min-width: 1024px)";

function subscribeLg(onChange: () => void) {
  const mq = window.matchMedia(LG_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getLgSnapshot() {
  return window.matchMedia(LG_QUERY).matches;
}

function getLgServerSnapshot() {
  return false;
}

function useIsLg() {
  return useSyncExternalStore(subscribeLg, getLgSnapshot, getLgServerSnapshot);
}

function isPortaledOverlayTarget(target: EventTarget | null) {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest("[data-radix-select-content]") ||
      target.closest("[data-radix-popper-content-wrapper]") ||
      target.closest("[data-radix-popover-content]") ||
      target.closest("[data-radix-menu-content]") ||
      target.closest("[role='listbox']"),
  );
}

interface PageFiltersProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  children?: ReactNode;
  /**
   * How many leading extras stay inline on lg+. Default 2.
   * Ignored when `primaryFilters` / `secondaryFilters` are provided.
   */
  primaryCount?: number;
  /** Explicit primary (inline on lg) filters. */
  primaryFilters?: ReactNode;
  /** Explicit overflow filters (always in the More menu). */
  secondaryFilters?: ReactNode;
  /**
   * Per-extra active flags in the same order as `children` (or
   * primary+secondary when those props are used). Badge counts only
   * filters currently inside the More menu.
   */
  activeFlags?: boolean[];
  /** Fallback badge count when `activeFlags` is omitted. */
  activeCount?: number;
  moreLabel?: string;
  className?: string;
}

function wrapExtra(child: ReactNode, key: string | number, fullWidth?: boolean) {
  return (
    <div
      key={key}
      className={cn(
        "min-w-[8.5rem] shrink-0",
        fullWidth ? "w-full [&>*]:w-full" : "w-[9.5rem] grow-0 [&>*]:w-full",
      )}
    >
      {child}
    </div>
  );
}

export function PageFilters({
  search,
  onSearchChange,
  searchPlaceholder = "Search...",
  children,
  primaryCount = 2,
  primaryFilters,
  secondaryFilters,
  activeFlags,
  activeCount,
  moreLabel,
  className,
}: PageFiltersProps) {
  const isLg = useIsLg();
  const hasSearch = onSearchChange !== undefined;

  const usingExplicitSplit =
    primaryFilters !== undefined || secondaryFilters !== undefined;

  const primaryExtras = usingExplicitSplit
    ? Children.toArray(primaryFilters).filter(Boolean)
    : [];
  const secondaryExtras = usingExplicitSplit
    ? Children.toArray(secondaryFilters).filter(Boolean)
    : [];
  const childExtras = usingExplicitSplit
    ? [...primaryExtras, ...secondaryExtras]
    : Children.toArray(children).filter(Boolean);

  const splitAt = usingExplicitSplit
    ? primaryExtras.length
    : Math.min(primaryCount, childExtras.length);

  const inlineExtras = isLg ? childExtras.slice(0, splitAt) : [];
  const menuExtras = isLg ? childExtras.slice(splitAt) : childExtras;
  const menuStartIndex = isLg ? splitAt : 0;

  const badgeCount = activeFlags
    ? activeFlags
        .slice(menuStartIndex, menuStartIndex + menuExtras.length)
        .filter(Boolean).length
    : (activeCount ?? 0);

  const showMore = menuExtras.length > 0;
  const triggerLabel =
    moreLabel ?? (isLg && inlineExtras.length > 0 ? "More filters" : "Filters");

  return (
    <div
      className={cn(
        "flex w-full min-w-0 flex-nowrap items-center gap-2",
        className,
      )}
    >
      {hasSearch && (
        <div
          className={cn(
            "relative min-w-0 w-full lg:max-w-xl",
            (inlineExtras.length > 0 || showMore) && "flex-1 basis-0",
          )}
        >
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            size={1}
            placeholder={searchPlaceholder}
            value={search ?? ""}
            onChange={(e) => onSearchChange(e.target.value)}
            className="block w-full min-w-0 pl-8"
          />
        </div>
      )}

      {inlineExtras.map((child, index) => wrapExtra(child, `inline-${index}`))}

      {showMore && (
        <Popover modal={false}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              className="shrink-0 gap-1.5"
            >
              <ListFilter className="size-3.5" />
              <span>{triggerLabel}</span>
              {badgeCount > 0 ? (
                <Badge
                  variant="secondary"
                  className="h-4 min-w-4 justify-center px-1 text-[10px] leading-none"
                >
                  {badgeCount}
                </Badge>
              ) : null}
            </Button>
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="z-40 w-[min(100vw-1.5rem,20rem)] space-y-2 p-3"
            onInteractOutside={(event) => {
              if (isPortaledOverlayTarget(event.target)) {
                event.preventDefault();
              }
            }}
            onFocusOutside={(event) => {
              if (isPortaledOverlayTarget(event.target)) {
                event.preventDefault();
              }
            }}
          >
            <div className="flex flex-col gap-2">
              {menuExtras.map((child, index) =>
                wrapExtra(child, `menu-${index}`, true),
              )}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

PageFilters.displayName = "PageFilters";
