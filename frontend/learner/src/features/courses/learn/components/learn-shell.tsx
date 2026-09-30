"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import type { ContentSubject, LessonDetail, LessonProgressRow } from "@/lib/api/services/course-player";
import { CourseSidebar } from "./sidebar";
import { LessonViewer } from "./lesson-viewer";
import { LearnToolbar } from "./learn-toolbar";
import { LearnSidePanel } from "./learn-side-panel";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import { playerShellClass } from "../lib/player-ui";

const SIDEBAR_WIDTH = "w-64 xl:w-72";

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
  nextLesson: { lessonId: string; title: string } | null;
  totalLessons: number;
  completedCount: number;
  activePanel: PanelId | null;
  isMarkingComplete: boolean;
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
  nextLesson,
  totalLessons,
  completedCount,
  activePanel,
  isMarkingComplete,
  onSelectLesson,
  onTogglePanel,
  onClosePanel,
  onMarkComplete,
}: LearnShellProps) {
  const progressPct = totalLessons > 0 ? (completedCount / totalLessons) * 100 : 0;
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);

  function selectLesson(id: string) {
    onSelectLesson(id);
    setMobileCurriculumOpen(false);
  }

  return (
    <div className={playerShellClass}>
      <div className={`hidden h-full shrink-0 flex-col lg:flex ${SIDEBAR_WIDTH}`}>
        <CourseSidebar
          subjects={content}
          progressMap={progressMap}
          selectedLessonId={selectedLessonId}
          onSelectLesson={selectLesson}
          totalLessons={totalLessons}
          completedCount={completedCount}
          courseTitle={courseTitle}
          layout="dock"
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col lg:min-h-0 lg:overflow-hidden">
        <LearnToolbar
          courseHref={courseHref}
          selectedLessonMeta={selectedLessonMeta}
          progressPct={progressPct}
          activePanel={activePanel}
          onTogglePanel={onTogglePanel}
          onJumpToCurriculum={() => setMobileCurriculumOpen(true)}
        />

        <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row lg:overflow-hidden">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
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
                onSelectLesson={selectLesson}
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

      {mobileCurriculumOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/50"
            aria-label="Close lessons"
            onClick={() => setMobileCurriculumOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[min(20rem,92vw)] flex-col bg-card shadow-2xl">
            <CourseSidebar
              subjects={content}
              progressMap={progressMap}
              selectedLessonId={selectedLessonId}
              onSelectLesson={selectLesson}
              totalLessons={totalLessons}
              completedCount={completedCount}
              courseTitle={courseTitle}
              layout="dock"
              onClose={() => setMobileCurriculumOpen(false)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
