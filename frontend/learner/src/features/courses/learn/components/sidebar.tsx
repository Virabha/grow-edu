"use client";

import { X } from "lucide-react";
import { ProgressBar } from "@/components/ui/progress-bar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";
import { CurriculumList } from "./curriculum-list";

export function CourseSidebar({
  subjects,
  progressMap,
  selectedLessonId,
  onSelectLesson,
  totalLessons,
  completedCount,
  courseTitle,
  layout = "dock",
  onClose,
}: {
  subjects: ContentSubject[];
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
  totalLessons: number;
  completedCount: number;
  courseTitle?: string;
  layout?: "dock" | "stack";
  onClose?: () => void;
}) {
  const overallPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const stacked = layout === "stack";

  return (
    <aside
      id={stacked ? undefined : "curriculum"}
      className={cn(
        "relative flex flex-col bg-card",
        stacked ? "border-t border-border" : "h-full border-r border-border",
      )}
    >
      <div className="flex shrink-0 items-start gap-2 border-b border-border px-3 py-2.5">
        <div className="min-w-0 flex-1">
          {courseTitle ? (
            <p className="line-clamp-1 text-sm font-semibold leading-tight tracking-tight text-foreground">
              {courseTitle}
            </p>
          ) : (
            <p className="text-sm font-semibold text-foreground">Lessons</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">
            <span className="font-medium tabular-nums text-foreground">
              {completedCount}/{totalLessons}
            </span>
            {" lessons · "}
            <span className="tabular-nums">{overallPct}%</span>
          </p>
          <ProgressBar
            value={overallPct}
            label={`${overallPct}% complete`}
            className="mt-2 h-1 rounded-full"
          />
        </div>
        {onClose ? (
          <Button
            variant="outline"
            size="icon-sm"
            className="shrink-0 shadow-xs"
            onClick={onClose}
            aria-label="Close lessons"
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </div>
      <div className={stacked ? "" : "min-h-0 flex-1 overflow-y-auto"}>
        <CurriculumList
          subjects={subjects}
          progressMap={progressMap}
          selectedLessonId={selectedLessonId}
          onSelectLesson={onSelectLesson}
        />
      </div>
    </aside>
  );
}
