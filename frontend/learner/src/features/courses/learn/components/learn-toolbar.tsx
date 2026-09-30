"use client";

import type { ElementType } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Download,
  Layers,
  MessageCircle,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import { playerEyebrowClass, playerToolbarClass } from "../lib/player-ui";

export const PANEL_LABELS: Record<PanelId, { label: string; icon: ElementType }> = {
  notes: { label: "Notes", icon: PenLine },
  qa: { label: "Q&A", icon: MessageCircle },
  resources: { label: "Files", icon: Download },
};

export function LearnToolbar({
  courseHref,
  selectedLessonMeta,
  progressPct,
  activePanel,
  onTogglePanel,
  onJumpToCurriculum,
}: {
  courseHref: string;
  selectedLessonMeta: FlatLesson | null;
  progressPct: number;
  activePanel: PanelId | null;
  onTogglePanel: (id: PanelId) => void;
  onJumpToCurriculum: () => void;
}) {
  return (
    <div className={playerToolbarClass}>
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-muted" aria-hidden>
        <div
          className="h-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <Button variant="outline" size="icon-sm" asChild className="shrink-0 shadow-xs">
        <Link href={courseHref} aria-label="Back to course">
          <ArrowLeft className="size-4" />
        </Link>
      </Button>

      <Button
        variant="outline"
        size="icon-sm"
        className="shrink-0 shadow-xs lg:hidden"
        onClick={onJumpToCurriculum}
        aria-label="Open lessons"
      >
        <Layers className="size-4" />
      </Button>

      {selectedLessonMeta ? (
        <div className="min-w-0 flex-1 px-0.5">
          <p className={cn(playerEyebrowClass, "truncate")}>
            {selectedLessonMeta.subjectName}
          </p>
          <p className="truncate text-sm font-semibold leading-tight text-foreground">
            {selectedLessonMeta.title}
          </p>
        </div>
      ) : (
        <div className="min-w-0 flex-1" />
      )}

      <div className="flex shrink-0 items-center gap-1">
        {(Object.keys(PANEL_LABELS) as PanelId[]).map((id) => {
          const entry = PANEL_LABELS[id];
          if (!entry) return null;
          const Icon = entry.icon;
          const isActive = activePanel === id;
          return (
            <Button
              key={id}
              variant={isActive ? "default" : "outline"}
              size="sm"
              onClick={() => onTogglePanel(id)}
              className="h-8 px-2 shadow-xs"
              aria-pressed={isActive}
              aria-label={entry.label}
              title={entry.label}
            >
              <Icon className="size-3.5" />
              <span className="hidden lg:inline">{entry.label}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
