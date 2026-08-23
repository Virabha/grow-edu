export const playerShellClass =
  "flex h-[calc(100dvh-3.5rem)] overflow-hidden bg-background lg:h-[calc(100dvh-4rem)]";

export const playerToolbarClass =
  "relative flex min-h-11 shrink-0 items-center justify-between gap-2 border-b border-border/80 bg-card/85 px-2.5 py-1.5 backdrop-blur-xl sm:px-3";

export const playerEyebrowClass =
  "text-[11px] font-semibold uppercase tracking-[0.16em] text-primary";

export const playerGoldEdgeClass =
  "pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-primary/80 to-transparent";

export const playerStageClass =
  "relative overflow-hidden bg-[var(--canvas-deeper)]";

export const playerCardClass =
  "rounded-xl border border-border/80 bg-card";

export const playerEmptyClass =
  "flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center";

export const playerPanelIdleClass =
  "h-8 gap-1.5 rounded-full px-2.5 text-[11px] font-medium text-muted-foreground hover:text-foreground";

export const playerPanelActiveClass =
  "h-8 gap-1.5 rounded-full border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary shadow-[0_0_0_3px_oklch(0.58_0.13_72_/_0.08)]";

export const playerLessonActiveClass =
  "bg-primary/10 text-primary";
