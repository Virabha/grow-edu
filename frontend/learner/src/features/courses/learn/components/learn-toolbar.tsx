"use client";

import type { ElementType } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  MessageCircle,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Sparkles,
} from "lucide-react";
import { BackLink } from "@/components/layout/back-link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import {
  playerEyebrowClass,
  playerPanelActiveClass,
  playerPanelIdleClass,
  playerToolbarClass,
} from "../lib/player-ui";

export const PANEL_LABELS: Record<PanelId, { label: string; icon: ElementType }> = {
  notes: { label: "Notes", icon: PenLine },
  qa: { label: "Q&A", icon: MessageCircle },
  resources: { label: "Resources", icon: Download },
  summary: { label: "Summary", icon: Sparkles },
};

export function LearnToolbar({
  courseHref,
  selectedLessonMeta,
  prevLesson,
  nextLesson,
  progressPct,
  sidebarCollapsed,
  activePanel,
  onToggleSidebar,
  onSelectLesson,
  onTogglePanel,
  onJumpToCurriculum,
}: {
  courseHref: string;
  selectedLessonMeta: FlatLesson | null;
  prevLesson: { lessonId: string; title: string } | null;
  nextLesson: { lessonId: string; title: string } | null;
  progressPct: number;
  sidebarCollapsed: boolean;
  activePanel: PanelId | null;
  onToggleSidebar: () => void;
  onSelectLesson: (id: string) => void;
  onTogglePanel: (id: PanelId) => void;
  onJumpToCurriculum: () => void;
}) {
  return (
    <div className={playerToolbarClass}>
      <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-muted" aria-hidden>
        <div
          className="h-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex min-w-0 items-center gap-1.5">
        <BackLink href={courseHref} className="hidden sm:inline-flex">
          Course
        </BackLink>

        <Button
          variant="ghost"
          size="icon"
          className="hidden size-8 text-muted-foreground hover:text-foreground lg:flex"
          onClick={onToggleSidebar}
          aria-label={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
        >
          {sidebarCollapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:text-foreground lg:hidden"
          onClick={onJumpToCurriculum}
          aria-label="Jump to curriculum"
        >
          <Layers className="size-4" />
        </Button>

        {prevLesson ? (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => onSelectLesson(prevLesson.lessonId)}
            aria-label={`Previous: ${prevLesson.title}`}
            className="text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </Button>
        ) : null}

        {selectedLessonMeta ? (
          <div className="min-w-0">
            <p className={cn(playerEyebrowClass, "truncate")}>{selectedLessonMeta.subjectName}</p>
            <p className="truncate text-sm font-semibold leading-tight text-foreground">
              {selectedLessonMeta.title}
            </p>
          </div>
        ) : null}

        {nextLesson ? (
          <Button
            size="icon-sm"
            onClick={() => onSelectLesson(nextLesson.lessonId)}
            aria-label={`Next: ${nextLesson.title}`}
            className="rounded-md"
          >
            <ChevronRight className="size-4" />
          </Button>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {(Object.keys(PANEL_LABELS) as PanelId[]).map((id) => {
          const entry = PANEL_LABELS[id];
          if (!entry) return null;
          const Icon = entry.icon;
          const isActive = activePanel === id;
          return (
            <Button
              key={id}
              variant="ghost"
              size="sm"
              onClick={() => onTogglePanel(id)}
              className={isActive ? playerPanelActiveClass : playerPanelIdleClass}
              aria-pressed={isActive}
            >
              <Icon className="size-3.5" />
              <span className="hidden sm:inline">{entry.label}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}
