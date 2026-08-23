"use client";

import type { ElementType } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Layers,
  Loader2,
  MessageCircle,
  PenLine,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import type { ContentSubject, LessonDetail, LessonProgressRow } from "@/lib/api/services/course-player";
import { CourseSidebar } from "./sidebar";
import { LessonViewer } from "./lesson-viewer";
import { NotesPanel, QAPanel, ResourcesPanel, SummaryPanel } from "./side-panels";
import type { FlatLesson } from "./learn-helpers";
import {
  playerEyebrowClass,
  playerGoldEdgeClass,
  playerPanelActiveClass,
  playerPanelIdleClass,
  playerShellClass,
  playerToolbarClass,
} from "./player-ui";

type PanelId = "notes" | "qa" | "resources" | "summary";

const PANEL_LABELS: Record<PanelId, { label: string; icon: ElementType }> = {
  notes: { label: "Notes", icon: PenLine },
  qa: { label: "Q&A", icon: MessageCircle },
  resources: { label: "Resources", icon: Download },
  summary: { label: "Summary", icon: Sparkles },
};

const SIDEBAR_WIDTH = "w-[min(18.5rem,88vw)]";

interface LearnShellProps {
  batchId: string;
  courseTitle: string;
  content: ContentSubject[];
  contentLoading: boolean;
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  selectedLessonMeta: FlatLesson | null;
  lessonDetail: LessonDetail | null | undefined;
  lessonLoading: boolean;
  prevLesson: { lessonId: string; title: string } | null;
  nextLesson: { lessonId: string; title: string } | null;
  totalLessons: number;
  completedCount: number;
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  activePanel: PanelId | null;
  isMarkingComplete: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onCloseMobileSidebar: () => void;
  onSelectLesson: (id: string) => void;
  onTogglePanel: (id: PanelId) => void;
  onClosePanel: () => void;
  onMarkComplete: () => void;
}

export type { PanelId };

export function LearnShell({
  batchId,
  courseTitle,
  content,
  contentLoading,
  progressMap,
  selectedLessonId,
  selectedLessonMeta,
  lessonDetail,
  lessonLoading,
  prevLesson,
  nextLesson,
  totalLessons,
  completedCount,
  sidebarCollapsed,
  mobileSidebarOpen,
  activePanel,
  isMarkingComplete,
  onToggleSidebar,
  onOpenMobileSidebar,
  onCloseMobileSidebar,
  onSelectLesson,
  onTogglePanel,
  onClosePanel,
  onMarkComplete,
}: LearnShellProps) {
  const progressPct = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;

  return (
    <div className={playerShellClass}>
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-foreground/45 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobileSidebar}
          aria-hidden="true"
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 top-14 z-50 flex flex-col border-r border-border/80 shadow-xl transition-transform duration-300 lg:relative lg:top-0 lg:z-auto lg:shadow-none lg:transition-none",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0",
          sidebarCollapsed
            ? "lg:w-0 lg:overflow-hidden lg:border-0 lg:opacity-0"
            : SIDEBAR_WIDTH,
        )}
        aria-hidden={sidebarCollapsed && !mobileSidebarOpen}
      >
        {(!sidebarCollapsed || mobileSidebarOpen) && (
          <div className={cn(SIDEBAR_WIDTH, "h-full shrink-0 overflow-hidden")}>
            <CourseSidebar
              subjects={content}
              progressMap={progressMap}
              selectedLessonId={selectedLessonId}
              onSelectLesson={onSelectLesson}
              onClose={onCloseMobileSidebar}
              totalLessons={totalLessons}
              completedCount={completedCount}
              courseTitle={courseTitle}
            />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div className={playerToolbarClass}>
          <div
            className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-muted/60"
            aria-hidden
          >
            <div
              className="h-full bg-primary transition-all duration-700 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex min-w-0 items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-8 text-muted-foreground hover:text-foreground lg:flex"
              onClick={onToggleSidebar}
              aria-label={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" />
              ) : (
                <PanelLeftClose className="size-4" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-muted-foreground hover:text-foreground lg:hidden"
              onClick={onOpenMobileSidebar}
              aria-label="Open curriculum"
            >
              <Layers className="size-4" />
            </Button>

            {prevLesson && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => onSelectLesson(prevLesson.lessonId)}
                aria-label={`Previous: ${prevLesson.title}`}
                className="text-muted-foreground hover:text-foreground"
              >
                <ChevronLeft className="size-4" />
              </Button>
            )}

            {selectedLessonMeta && (
              <div className="min-w-0">
                <p className={cn(playerEyebrowClass, "truncate")}>
                  {selectedLessonMeta.subjectName}
                </p>
                <p className="truncate font-display text-sm font-semibold leading-tight text-foreground">
                  {selectedLessonMeta.title}
                </p>
              </div>
            )}

            {nextLesson && (
              <Button
                size="icon-sm"
                onClick={() => onSelectLesson(nextLesson.lessonId)}
                aria-label={`Next: ${nextLesson.title}`}
                className="rounded-full"
              >
                <ChevronRight className="size-4" />
              </Button>
            )}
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

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <div className="flex min-w-0 flex-1 flex-col">
            {contentLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-8 animate-spin text-primary/40" />
              </div>
            ) : (
              <LessonViewer
                batchId={batchId}
                lesson={lessonLoading ? null : lessonDetail ?? null}
                lessonMeta={selectedLessonMeta}
                progress={
                  selectedLessonId
                    ? progressMap.get(selectedLessonId)
                    : undefined
                }
                nextLesson={nextLesson}
                onMarkComplete={onMarkComplete}
                isMarkingComplete={isMarkingComplete}
                onSelectLesson={onSelectLesson}
                onOpenNotes={() => {
                  if (activePanel !== "notes") onTogglePanel("notes");
                }}
                onOpenQA={() => {
                  if (activePanel !== "qa") onTogglePanel("qa");
                }}
              />
            )}
          </div>

          {activePanel && (
            <>
              <button
                type="button"
                className="absolute inset-0 z-20 bg-foreground/40 backdrop-blur-[2px] sm:hidden"
                onClick={onClosePanel}
                aria-label="Close panel"
              />
              <aside className="absolute inset-y-0 right-0 z-30 flex h-full w-full max-w-[22rem] flex-col border-l border-border/80 bg-card shadow-xl sm:relative sm:z-auto sm:max-w-none sm:w-[22rem] sm:shadow-none">
                <div className={playerGoldEdgeClass} aria-hidden />
                <div className="flex shrink-0 items-center justify-between border-b border-border/80 px-3.5 py-2">
                  <span className={playerEyebrowClass}>
                    {PANEL_LABELS[activePanel]?.label}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7"
                    onClick={onClosePanel}
                    aria-label="Close panel"
                  >
                    <X className="size-3.5" />
                  </Button>
                </div>

                <div className="min-h-0 flex-1 overflow-hidden">
                  {activePanel === "notes" && selectedLessonId && (
                    <NotesPanel batchId={batchId} lessonId={selectedLessonId} />
                  )}
                  {activePanel === "qa" && selectedLessonId && (
                    <QAPanel
                      key={selectedLessonId}
                      batchId={batchId}
                      lessonId={selectedLessonId}
                      subjectId={selectedLessonMeta?.subjectId}
                    />
                  )}
                  {activePanel === "resources" && <ResourcesPanel batchId={batchId} />}
                  {activePanel === "summary" && selectedLessonId && (
                    <SummaryPanel lessonId={selectedLessonId} />
                  )}
                </div>
              </aside>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
