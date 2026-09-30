"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, BookOpen, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { playerStageClass } from "../lib/player-ui";

export function PlaceholderStage({
  icon: Icon,
  title,
  subtitle,
  children,
  live = false,
}: {
  icon: LucideIcon;
  title: string;
  subtitle?: string | null;
  children?: ReactNode;
  live?: boolean;
}) {
  return (
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-3 bg-muted/40 px-4 py-10">
      <div
        className={cn(
          "flex size-12 items-center justify-center rounded-md",
          live ? "bg-destructive/15 text-destructive" : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-6" />
      </div>
      <div className="text-center">
        <p className="text-base font-semibold leading-snug text-foreground sm:text-lg">{title}</p>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children ? (
        <div className="flex w-full max-w-lg flex-col items-center gap-3">{children}</div>
      ) : null}
    </div>
  );
}

export function MediaUnavailableStage({
  kind,
  onSkip,
}: {
  kind: "video" | "audio" | "document";
  onSkip?: (() => void) | null;
}) {
  const [reported, setReported] = useState(false);
  const label = kind === "audio" ? "audio file" : kind === "document" ? "document" : "video";
  return (
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">This {label} is unavailable</p>
        <p className="text-sm text-muted-foreground">{"We've notified your instructor."}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {!reported ? (
          <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={() => setReported(true)}>
            <AlertCircle className="size-3.5" />
            Report issue
          </Button>
        ) : (
          <span className="text-sm text-muted-foreground">Issue reported.</span>
        )}
        {onSkip ? (
          <Button type="button" size="sm" onClick={onSkip} className="gap-1.5">
            Skip to next lesson
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function LessonLoadingStage() {
  return (
    <div className={cn(playerStageClass, "flex items-center justify-center")}>
      <Loader2 className="size-8 animate-spin text-white/40" />
    </div>
  );
}

export function UnsupportedLessonStage() {
  return (
    <PlaceholderStage
      icon={BookOpen}
      title="Lesson type not supported"
      subtitle="This lesson cannot be opened in this viewer."
    />
  );
}
