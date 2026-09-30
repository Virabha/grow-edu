"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  Code2,
  FileText,
  Headphones,
  ListChecks,
  Lock,
  PenLine,
  Radio,
  Type,
  Video,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";
import type {
  ContentLesson,
  ContentSubject,
  LessonProgressRow,
} from "@/lib/api/services/course-player";
import { displayTitle } from "@/features/batches/lib/batch-helpers";
import { formatLessonDuration } from "../lib/learn-helpers";
import { playerLessonActiveClass } from "../lib/player-ui";

function LessonTypeIcon({ type, className }: { type: string; className?: string }) {
  if (type === "VIDEO") return <Video className={className} />;
  if (type === "AUDIO") return <Headphones className={className} />;
  if (type === "TEXT") return <Type className={className} />;
  if (type === "RICH") return <BookOpen className={className} />;
  if (type === "DOCUMENT") return <FileText className={className} />;
  if (type === "QUIZ") return <ListChecks className={className} />;
  if (type === "LIVE_SESSION") return <Radio className={className} />;
  if (type === "CODING") return <Code2 className={className} />;
  if (type === "ASSIGNMENT") return <PenLine className={className} />;
  return <Circle className={className} />;
}

function LessonRow({
  lesson,
  progress,
  isSelected,
  ordinal,
  onSelect,
}: {
  lesson: ContentLesson;
  progress: LessonProgressRow | undefined;
  isSelected: boolean;
  ordinal: number;
  onSelect: () => void;
}) {
  const isComplete = progress?.completed === true;
  const isLocked = lesson.locked;
  const watchPct =
    lesson.duration && lesson.duration > 0 && progress?.watchedSeconds
      ? Math.min(100, Math.round((progress.watchedSeconds / lesson.duration) * 100))
      : 0;
  const duration = formatLessonDuration(lesson.duration);

  return (
    <li>
      <button
        type="button"
        disabled={isLocked}
        onClick={onSelect}
        aria-current={isSelected ? "true" : undefined}
        className={cn(
          "group relative mx-1.5 my-0.5 flex w-[calc(100%-0.75rem)] items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
          isSelected
            ? playerLessonActiveClass
            : "text-muted-foreground hover:bg-muted hover:text-foreground",
          isLocked && "cursor-not-allowed opacity-40",
        )}
      >
        <span className="shrink-0">
          {isLocked ? (
            <Lock className="size-3.5 text-muted-foreground" />
          ) : isComplete ? (
            <CheckCircle2 className="size-3.5 text-primary" />
          ) : (
            <LessonTypeIcon
              type={lesson.type}
              className={cn("size-3.5", isSelected ? "text-primary" : "text-muted-foreground")}
            />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-[13px] leading-snug",
                isSelected
                  ? "font-semibold text-foreground"
                  : isComplete
                    ? "text-muted-foreground line-through decoration-muted-foreground/40"
                    : "text-foreground group-hover:text-foreground",
              )}
            >
              {displayTitle(lesson.title, `Lesson ${ordinal}`)}
            </span>
            {duration ? (
              <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
                {duration}
              </span>
            ) : null}
          </span>
          {watchPct > 0 && !isComplete ? (
            <ProgressBar
              value={watchPct}
              label={`${watchPct}% watched`}
              className="mt-1 h-0.5"
            />
          ) : null}
        </span>
      </button>
    </li>
  );
}

function SubjectSection({
  subject,
  index,
  progressMap,
  selectedLessonId,
  onSelectLesson,
}: {
  subject: ContentSubject;
  index: number;
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
}) {
  const hasSelected = subject.lessons.some((l) => l.lessonId === selectedLessonId);
  const [open, setOpen] = useState(hasSelected);
  const [wasSelected, setWasSelected] = useState(hasSelected);

  if (hasSelected !== wasSelected) {
    setWasSelected(hasSelected);
    if (hasSelected) setOpen(true);
  }

  const completedInSubject = subject.lessons.filter(
    (l) => progressMap.get(l.lessonId)?.completed === true,
  ).length;

  return (
    <div className="border-b border-border last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-muted/60",
          open && "bg-muted/40",
        )}
        aria-expanded={open}
      >
        {subject.color ? (
          <span
            className="size-2 shrink-0 rounded-full"
            style={{ background: subject.color }}
            aria-hidden
          />
        ) : (
          <span
            className={cn(
              "shrink-0 font-mono text-[10px] tabular-nums",
              hasSelected ? "text-primary" : "text-muted-foreground",
            )}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold leading-snug text-foreground">
          {subject.name}
        </span>
        <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
          {completedInSubject}/{subject.lessons.length}
        </span>
        <ChevronDown
          className={cn(
            "size-3.5 shrink-0 text-muted-foreground transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>
      {open ? (
        <ul className="pb-1">
          {subject.lessons.map((lesson, index) => (
            <LessonRow
              key={lesson.lessonId}
              lesson={lesson}
              progress={progressMap.get(lesson.lessonId)}
              isSelected={lesson.lessonId === selectedLessonId}
              ordinal={index + 1}
              onSelect={() => !lesson.locked && onSelectLesson(lesson.lessonId)}
            />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function CurriculumList({
  subjects,
  progressMap,
  selectedLessonId,
  onSelectLesson,
}: {
  subjects: ContentSubject[];
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
}) {
  return (
    <nav aria-label="Course curriculum">
      {subjects.map((subject, idx) => (
        <SubjectSection
          key={subject.subjectId}
          subject={subject}
          index={idx}
          progressMap={progressMap}
          selectedLessonId={selectedLessonId}
          onSelectLesson={onSelectLesson}
        />
      ))}
    </nav>
  );
}
