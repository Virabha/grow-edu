export const catalogContainerClass = "container mx-auto px-4 sm:px-6 lg:px-8";

export const catalogSectionClass = "pt-4 pb-8 md:pt-5 md:pb-10";

export const catalogHeaderGapClass = "mb-4 md:mb-5";

/** Dashed empty box used by CatalogEmpty (and mirrored by EmptyState). */
export const catalogEmptyClass =
  "flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center";

export const catalogGridClass =
  "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

/** Portrait faculty cards stay 2-up on phones so 4/5 media is not a full-screen slab. */
export const catalogInstructorGridClass =
  "grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 lg:gap-4";

export const catalogCardClass =
  "group relative flex h-full flex-col overflow-hidden rounded-xl border border-border/80 bg-card outline-none transition-all duration-300 hover:-translate-y-1 hover:border-primary/45 hover:shadow-[0_22px_48px_-20px_rgba(28,25,23,0.3)] focus-visible:ring-2 focus-visible:ring-primary/50";

export const catalogGoldEdgeClass =
  "pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-primary/80 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100";

export const catalogMediaClass =
  "relative aspect-[16/10] overflow-hidden bg-foreground";

export const catalogGlassPillClass =
  "inline-flex max-w-[11rem] items-center truncate rounded-full border border-white/25 bg-white/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md";

export const catalogOverlayTitleClass =
  "font-display line-clamp-2 text-lg font-medium leading-snug tracking-tight text-white transition-colors duration-300 group-hover:text-primary sm:text-xl";

export const catalogOverlayMetaClass =
  "flex min-w-0 items-center gap-1.5 truncate text-[13px] text-white/72";

export const catalogCompactBodyClass = "flex flex-1 flex-col gap-1.5 px-3.5 py-3";

export const catalogPortraitMediaClass =
  "relative aspect-[4/5] overflow-hidden bg-muted";

export const catalogCardBodyClass = "flex flex-1 flex-col px-4 py-3.5";

export const catalogCardTitleClass =
  "font-display mt-0.5 line-clamp-2 text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary sm:text-lg";

export const catalogEyebrowClass =
  "text-[11px] font-semibold uppercase tracking-[0.16em] text-primary";

export const catalogMetaClass =
  "mt-1 flex min-w-0 items-center gap-1.5 truncate text-sm text-muted-foreground";

export const catalogArrowClass =
  "flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground group-hover:shadow-none";

/** Shared height for every control in CatalogToolbar filter rows. */
export const catalogToolbarControlClass = "h-9";

export const catalogPillActiveClass =
  "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-primary bg-primary px-2 text-[11px] font-medium leading-none text-primary-foreground transition-colors";

export const catalogPillIdleClass =
  "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-border/80 bg-background px-2 text-[11px] font-medium leading-none text-muted-foreground transition-colors hover:border-primary/45 hover:text-primary";

export const catalogSearchClass =
  "flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-2 transition-[border-color] focus-within:border-primary/50";

export const catalogSearchInputClass =
  "h-full min-h-0 flex-1 border-0 bg-transparent px-0 py-0 text-sm leading-none shadow-none placeholder:text-muted-foreground/60 focus-visible:ring-0";

export const catalogSegmentGroupClass =
  "flex h-9 shrink-0 items-stretch overflow-hidden rounded-full border border-border/80";

export const catalogSegmentButtonClass =
  "inline-flex h-9 items-center px-2 text-[11px] font-medium leading-none transition-colors";

export const catalogSelectTriggerClass =
  "h-9 w-[132px] rounded-full border-border/80 text-[11px]";

export const catalogToolbarClearButtonClass =
  "size-9 shrink-0 rounded-full p-0 text-muted-foreground hover:text-foreground";

/** Horizontal chip scroller: still swipeable, never shows a scrollbar. */
export const catalogChipScrollerClass =
  "flex h-9 min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scrollbar-hide";

export const catalogDarkOutlineClass =
  "h-10 rounded-full border-background/40 bg-transparent px-5 text-background shadow-none hover:border-background/60 hover:bg-background/10 hover:text-background";
