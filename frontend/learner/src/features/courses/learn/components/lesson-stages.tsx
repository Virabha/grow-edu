"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { AlertCircle, BookOpen, Loader2, MessageCircle, SearchX } from "lucide-react";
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

const MEDIA_LABELS: Record<"video" | "audio" | "document", string> = {
  video: "video",
  audio: "audio file",
  document: "document",
};

export function MediaUnavailableStage({
  kind,
  onSkip,
  onAskInstructor,
}: {
  kind: "video" | "audio" | "document";
  onSkip?: (() => void) | null;
  onAskInstructor?: (() => void) | null;
}) {
  return (
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <AlertCircle className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">
          This {MEDIA_LABELS[kind]} is no longer available
        </p>
        <p className="text-sm text-muted-foreground">
          Nothing is stored against this lesson yet, so there is nothing to open.
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {onSkip ? (
          <Button type="button" size="sm" onClick={onSkip} className="gap-1.5">
            Skip to next lesson
          </Button>
        ) : null}
        {onAskInstructor ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={onAskInstructor}
          >
            <MessageCircle className="size-3.5" />
            Ask your instructor
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function LessonNotFoundStage({
  onGoToResume,
}: {
  onGoToResume?: (() => void) | null;
}) {
  return (
    <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
      <div className="flex size-12 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <SearchX className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-foreground">
          This lesson isn&rsquo;t part of this batch
        </p>
        <p className="text-sm text-muted-foreground">
          The link may be out of date, or the lesson may have been removed.
        </p>
      </div>
      {onGoToResume ? (
        <Button type="button" size="sm" onClick={onGoToResume} className="gap-1.5">
          Go to where you left off
        </Button>
      ) : null}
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
