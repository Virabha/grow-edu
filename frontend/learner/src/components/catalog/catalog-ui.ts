export const catalogContainerClass =
  "container mx-auto px-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] lg:pl-[max(2rem,env(safe-area-inset-left))] lg:pr-[max(2rem,env(safe-area-inset-right))]";

export const catalogSectionClass = "py-6 md:py-8";

export const catalogHeaderGapClass = "mb-3 md:mb-4";

export const catalogEmptyClass =
  "flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/40 px-6 py-8 text-center";

export const catalogGridClass = "grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4";

export const catalogInstructorGridClass = catalogGridClass;

export const pressClass =
  "press-y motion-reduce:transition-none";

export const catalogThumbClass =
  "relative size-10 shrink-0 overflow-hidden rounded-md bg-muted";

export const letterTileClass =
  "flex size-10 shrink-0 items-center justify-center rounded-md bg-(--h-tint) text-sm font-bold text-primary";

export const catalogRowClass =
  "flex min-w-0 items-center gap-2.5 rounded-md border border-border bg-card p-3 outline-none hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-primary/40";

export const catalogActionClass =
  "shrink-0 text-sm font-semibold text-primary";

export const catalogChipClass =
  "inline-flex max-w-[12rem] items-center truncate rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground";

export const catalogOverlayMetaClass =
  "flex min-w-0 items-start gap-1.5 text-xs text-muted-foreground";

export const catalogEyebrowClass =
  "text-sm font-semibold text-primary";

export const catalogPillActiveClass =
  "inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full bg-(--h-button) text-(--h-on-button) px-4 text-sm font-semibold leading-none";

export const catalogPillIdleClass =
  "inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-full border border-(--h-button-line) bg-card px-4 text-sm font-semibold leading-none text-foreground hover:border-foreground";

/** Shared width for listing / header / section search fields (not tiny w-44). */
export const catalogSearchWidthClass =
  "w-full min-w-0 flex-1 sm:min-w-[16rem] sm:w-80 sm:flex-none lg:w-96 lg:max-w-2xl";

export const catalogSearchClass =
  `flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 focus-within:border-primary ${catalogSearchWidthClass}`;

export const catalogToolbarSearchClass =
  "flex h-11 w-full min-w-0 items-center gap-2 rounded-full border border-border bg-card px-4 focus-within:border-primary lg:w-72 lg:flex-none";

export const catalogHeroSearchClass =
  "flex h-12 w-full min-w-0 max-w-md items-center gap-2 rounded-full bg-background px-4 text-foreground focus-within:ring-2 focus-within:ring-(--h-night)";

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

export const catalogSegmentGroupClass =
  "flex h-9 shrink-0 items-stretch overflow-hidden rounded-md border border-border";

export const catalogSegmentButtonClass =
  "inline-flex h-9 items-center px-2 text-[11px] font-medium leading-none";

export const catalogSelectTriggerClass =
  "h-10 w-[176px] rounded-full border-(--h-button-line) bg-card px-4 text-sm font-semibold";

export const catalogToolbarClearButtonClass =
  "size-8 shrink-0 rounded-md p-0 text-muted-foreground hover:text-foreground";

export const catalogChipScrollerClass =
  "flex h-10 min-w-0 items-center gap-1.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden scrollbar-hide";

export const catalogChipWrapClass = "flex flex-wrap gap-1.5";
