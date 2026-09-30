"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, Clock, FileText, Video } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { catalogEyebrowClass } from "@/components/catalog/catalog-ui";
import { useBatchCurriculum } from "@/lib/hooks/use-batches";
import type { BatchSubject, CurriculumSubject } from "@/lib/api/services/batches";
import { cn } from "@/lib/utils";
import { displayTitle, formatDuration } from "../lib/batch-helpers";

export function BatchCurriculum({
  batchId,
  subjects,
}: {
  batchId: string;
  subjects: BatchSubject[];
}) {
  const { data: curriculum, isLoading } = useBatchCurriculum(batchId);
  const hasCurriculum = Array.isArray(curriculum) && curriculum.length > 0;
  const hasSubjects = subjects.length > 0;
  if (!hasCurriculum && !hasSubjects && !isLoading) return null;

  const totalLessons = hasCurriculum
    ? curriculum.reduce((a, s) => a + s.lessons.length, 0)
    : 0;

  return (
    <section>
      <div className="flex flex-wrap items-baseline gap-3">
        <div>
          <p className={catalogEyebrowClass}>Syllabus</p>
          <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
            Curriculum
          </h2>
        </div>
        {hasCurriculum && totalLessons > 0 ? (
          <span className="text-sm text-muted-foreground">
            {totalLessons} lesson{totalLessons === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : hasCurriculum ? (
        <div className="mt-4 overflow-hidden rounded-xl border border-border/80">
          {curriculum.map((subject, idx) => (
            <div key={subject.subjectId} className={cn(idx > 0 && "border-t border-border/80")}>
              <CurriculumSubjectItem
                subject={subject}
                position={idx + 1}
                defaultOpen={idx === 0}
              />
            </div>
          ))}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border/60 overflow-hidden rounded-xl border border-border/80">
          {subjects.map((s) => (
            <li key={s.subjectId} className="flex items-center gap-3 px-4 py-3.5">
              {s.color ? (
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
              ) : (
                <BookOpen className="size-4 text-muted-foreground/50" />
              )}
              <span className="text-sm font-medium">{s.name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function CurriculumSubjectItem({
  subject,
  position,
  defaultOpen,
}: {
  subject: CurriculumSubject;
  position: number;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const totalDuration = subject.lessons.reduce((acc, lesson) => acc + (lesson.duration ?? 0), 0);
  const subjectName = displayTitle(subject.name, `Section ${position}`);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-muted/40">
        <span className="font-display text-sm font-medium">{subjectName}</span>
        <span className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
          {subject.lessons.length} lesson{subject.lessons.length === 1 ? "" : "s"}
          {totalDuration > 0 ? ` · ${formatDuration(totalDuration)}` : ""}
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="divide-y divide-border/50">
          {subject.lessons.map((lesson, lessonIdx) => (
            <li key={lesson.lessonId} className="flex items-center gap-3 px-4 py-2.5">
              {lesson.type === "DOCUMENT" || lesson.type === "TEXT" ? (
                <FileText className="size-3.5 text-muted-foreground/60" />
              ) : (
                <Video className="size-3.5 text-muted-foreground/60" />
              )}
              <span className="min-w-0 flex-1 truncate text-sm text-foreground/80">
                {displayTitle(lesson.title, `Lesson ${lessonIdx + 1}`)}
              </span>
              {lesson.duration ? (
                <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                  <Clock className="size-3" />
                  {formatDuration(lesson.duration)}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}
