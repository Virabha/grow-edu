"use client";

import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ContentSubject, LessonDetail, LessonProgressRow } from "@/lib/api/services/course-player";
import { CourseSidebar } from "./sidebar";
import { LessonViewer } from "./lesson-viewer";
import { LearnToolbar } from "./learn-toolbar";
import { LearnSidePanel } from "./learn-side-panel";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import { playerShellClass } from "../lib/player-ui";

const SIDEBAR_WIDTH = "w-[min(18.5rem,88vw)]";

export type { PanelId };

interface LearnShellProps {
  batchId: string;
  courseHref: string;
  courseTitle: string;
  content: ContentSubject[];
  contentLoading: boolean;
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  selectedLessonMeta: FlatLesson | null;
  lessonDetail: LessonDetail | null | undefined;
  lessonLoading: boolean;
  lessonUnavailable: boolean;
  resumeLessonId: string | null;
  prevLesson: { lessonId: string; title: string } | null;
  nextLesson: { lessonId: string; title: string } | null;
  totalLessons: number;
  completedCount: number;
  sidebarCollapsed: boolean;
  activePanel: PanelId | null;
  isMarkingComplete: boolean;
  onToggleSidebar: () => void;
  onSelectLesson: (id: string) => void;
  onTogglePanel: (id: PanelId) => void;
  onClosePanel: () => void;
  onMarkComplete: () => void;
}

export function LearnShell({
  batchId,
  courseHref,
  courseTitle,
  content,
  contentLoading,
  progressMap,
  selectedLessonId,
  selectedLessonMeta,
  lessonDetail,
  lessonLoading,
  lessonUnavailable,
  resumeLessonId,
  prevLesson,
  nextLesson,
  totalLessons,
  completedCount,
  sidebarCollapsed,
  activePanel,
  isMarkingComplete,
  onToggleSidebar,
  onSelectLesson,
  onTogglePanel,
  onClosePanel,
  onMarkComplete,
}: LearnShellProps) {
  const progressPct = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;

  function jumpToCurriculum() {
    document.getElementById("curriculum")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className={playerShellClass}>
      <div
        className={cn(
          "hidden lg:flex lg:h-full lg:shrink-0 lg:flex-col",
          sidebarCollapsed ? "lg:w-0 lg:overflow-hidden lg:opacity-0" : SIDEBAR_WIDTH,
        )}
        aria-hidden={sidebarCollapsed}
      >
        {!sidebarCollapsed ? (
          <div className={cn(SIDEBAR_WIDTH, "h-full shrink-0 overflow-hidden")}>
            <CourseSidebar
              subjects={content}
              progressMap={progressMap}
              selectedLessonId={selectedLessonId}
              onSelectLesson={onSelectLesson}
              totalLessons={totalLessons}
              completedCount={completedCount}
              courseTitle={courseTitle}
              layout="dock"
            />
          </div>
        ) : null}
      </div>

      <div className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
        <LearnToolbar
          courseHref={courseHref}
          selectedLessonMeta={selectedLessonMeta}
          prevLesson={prevLesson}
          nextLesson={nextLesson}
          progressPct={progressPct}
          sidebarCollapsed={sidebarCollapsed}
          activePanel={activePanel}
          onToggleSidebar={onToggleSidebar}
          onSelectLesson={onSelectLesson}
          onTogglePanel={onTogglePanel}
          onJumpToCurriculum={jumpToCurriculum}
        />

        <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
          <div className="flex min-w-0 flex-col lg:min-h-0 lg:flex-1">
            {contentLoading ? (
              <div className="flex aspect-video items-center justify-center lg:flex-1">
                <Loader2 className="size-8 animate-spin text-primary/40" />
              </div>
            ) : (
              <LessonViewer
                batchId={batchId}
                lesson={lessonLoading ? null : lessonDetail ?? null}
                lessonMeta={selectedLessonMeta}
                progress={selectedLessonId ? progressMap.get(selectedLessonId) : undefined}
                nextLesson={nextLesson}
                lessonUnavailable={lessonUnavailable}
                resumeLessonId={resumeLessonId}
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

          {activePanel ? (
            <LearnSidePanel
              batchId={batchId}
              selectedLessonId={selectedLessonId}
              selectedLessonMeta={selectedLessonMeta}
              activePanel={activePanel}
              onClose={onClosePanel}
            />
          ) : null}
        </div>
      </div>

      <div className="lg:hidden">
        <CourseSidebar
          subjects={content}
          progressMap={progressMap}
          selectedLessonId={selectedLessonId}
          onSelectLesson={onSelectLesson}
          totalLessons={totalLessons}
          completedCount={completedCount}
          courseTitle={courseTitle}
          layout="stack"
        />
      </div>
    </div>
  );
}
