export type CatalogTone = "batch" | "course" | "instructor" | "neutral";

export const catalogContainerClass =
  "container mx-auto px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]";

export const catalogSectionClass = "pt-4 pb-6 md:pt-5 md:pb-8";

export const catalogHeaderGapClass = "mb-3 md:mb-4";

export const catalogEmptyClass =
  "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/40 px-6 py-8 text-center";

export const catalogGridClass = "grid grid-cols-1 gap-2 lg:grid-cols-2";

export const catalogInstructorGridClass = catalogGridClass;

export const pressClass =
  "press-y motion-reduce:transition-none";

export const catalogThumbClass =
  "relative size-10 shrink-0 overflow-hidden rounded-md bg-muted";

export const letterTileClass =
  "flex size-10 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-[11px] font-medium text-muted-foreground";

export const catalogRailClass: Record<CatalogTone, string> = {
  batch: "border-l-[4px] border-l-primary",
  course: "border-l-[4px] border-l-code",
  instructor: "border-l-[4px] border-l-zinc-400 dark:border-l-zinc-500",
  neutral: "border-l-[4px] border-l-zinc-300 dark:border-l-zinc-600",
};

export const catalogRowClass =
  "flex min-w-0 items-center gap-2.5 rounded-md border border-border bg-card py-2.5 pr-3 pl-2.5 outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-primary/40";

export const catalogActionClass =
  "shrink-0 font-mono text-[11px] font-medium text-muted-foreground";

export const catalogChipClass =
  "inline-flex max-w-[12rem] items-center truncate rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-foreground";

export const catalogOverlayMetaClass =
  "flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-muted-foreground";

export const catalogEyebrowClass =
  "font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground";

export const catalogPillActiveClass =
  "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-md bg-primary px-2.5 text-[11px] font-medium leading-none text-primary-foreground";

export const catalogPillIdleClass =
  "inline-flex h-9 shrink-0 items-center whitespace-nowrap rounded-md border border-border bg-card px-2.5 text-[11px] font-medium leading-none text-muted-foreground hover:border-primary/50 hover:text-foreground";

/** Shared width for listing / header / section search fields (not tiny w-44). */
export const catalogSearchWidthClass =
  "w-full min-w-0 flex-1 sm:min-w-[16rem] sm:w-80 sm:flex-none lg:w-96 lg:max-w-2xl";

export const catalogSearchClass =
  `flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 focus-within:border-primary ${catalogSearchWidthClass}`;

export const catalogToolbarSearchClass =
  "flex h-9 w-full min-w-0 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 focus-within:border-primary lg:w-64 lg:flex-none";

export const catalogHeroSearchClass =
  "flex h-9 w-full min-w-0 max-w-md items-center gap-1.5 rounded-md border border-border bg-background/90 px-2.5 shadow-sm backdrop-blur-sm focus-within:border-primary";

export const catalogToolbarRowClass =
  "mb-4 flex min-w-0 flex-col gap-2 lg:flex-row lg:items-center";

export const catalogSearchBarClass =
  "flex h-10 min-w-0 w-full max-w-2xl items-stretch overflow-hidden rounded-md border border-border bg-card focus-within:border-primary";

export const catalogSearchSubmitClass =
  "inline-flex h-full shrink-0 items-center bg-primary px-3.5 font-mono text-[11px] font-medium text-primary-foreground hover:bg-primary/90";

export const catalogSearchInputClass =
  "h-full min-h-0 flex-1 border-0 bg-transparent px-0 py-0 text-sm leading-none shadow-none placeholder:text-muted-foreground focus-visible:ring-0";

export const catalogMediaFrameClass =
  "relative aspect-video w-full overflow-hidden rounded-md border border-border bg-muted";

export const catalogBannerStripClass =
  "promo-rail relative h-[13rem] w-full shrink-0 overflow-hidden rounded-md bg-[#0A0A0A] ring-1 ring-black/10 dark:ring-white/10 sm:h-[16rem] lg:h-[18.5rem]";

export const catalogBannerCopyClass =
  "absolute inset-0 z-[1] flex max-w-[min(40rem,calc(100%-3.5rem))] flex-col justify-end px-4 pb-10 sm:max-w-[min(44rem,calc(100%-9rem))] sm:px-[4.5rem] sm:pb-9";

export const catalogBannerBarClass =
  "flex min-w-0 max-w-[min(calc(100%-3.25rem),22rem)] items-center gap-1.5 rounded-md border border-border bg-card/90 px-1.5 py-1";

export const catalogBannerCtaClass =
  "mt-2.5 inline-flex h-8 w-fit shrink-0 items-center rounded-md bg-[#1D4ED8] px-3 font-mono text-[11px] font-medium text-white hover:bg-[#1D4ED8]/90";

export const catalogSegmentGroupClass =
  "flex h-9 shrink-0 items-stretch overflow-hidden rounded-md border border-border";

export const catalogSegmentButtonClass =
  "inline-flex h-9 items-center px-2 text-[11px] font-medium leading-none";

export const catalogSelectTriggerClass =
  "h-9 w-[148px] rounded-md border-border text-[11px]";

export const catalogToolbarClearButtonClass =
  "size-8 shrink-0 rounded-md p-0 text-muted-foreground hover:text-foreground";

export const catalogChipScrollerClass =
  "flex h-9 min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scrollbar-hide";

export const catalogChipWrapClass = "flex flex-wrap gap-1.5";
