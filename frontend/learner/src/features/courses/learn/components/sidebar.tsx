"use client";

import { ProgressBar } from "@/components/ui/progress-bar";
import { cn } from "@/lib/utils";
import type { ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";
import { CurriculumList } from "./curriculum-list";
import { playerEyebrowClass } from "../lib/player-ui";

function ProgressRing({ value }: { value: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const size = 36;
  const stroke = 2.75;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Course progress"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="text-primary transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold tabular-nums text-primary">
        {clamped}
      </span>
    </div>
  );
}

export function CourseSidebar({
  subjects,
  progressMap,
  selectedLessonId,
  onSelectLesson,
  totalLessons,
  completedCount,
  courseTitle,
  layout = "dock",
}: {
  subjects: ContentSubject[];
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
  totalLessons: number;
  completedCount: number;
  courseTitle?: string;
  layout?: "dock" | "stack";
}) {
  const overallPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
  const stacked = layout === "stack";

  return (
    <aside
      id="curriculum"
      className={cn(
        "relative flex flex-col bg-card",
        stacked ? "border-t border-border" : "h-full border-r border-border",
      )}
    >
      <div className="shrink-0 border-b border-border px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <ProgressRing value={overallPct} />
          <div className="min-w-0 flex-1">
            <p className={playerEyebrowClass}>Curriculum</p>
            {courseTitle ? (
              <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold leading-snug tracking-tight text-foreground">
                {courseTitle}
              </p>
            ) : null}
          </div>
        </div>
        <div className="mt-2 space-y-1">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="text-muted-foreground">Progress</span>
            <span className="tabular-nums text-foreground/75">
              {completedCount} / {totalLessons}
            </span>
          </div>
          <ProgressBar value={overallPct} label={`${overallPct}% complete`} className="h-1 rounded-md" />
        </div>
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
