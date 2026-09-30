"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  File,
  FileText,
  Lock,
  PlayCircle,
  Radio,
  Trophy,
  Volume2,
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
  if (type === "VIDEO") return <PlayCircle className={className} />;
  if (type === "AUDIO") return <Volume2 className={className} />;
  if (type === "TEXT") return <FileText className={className} />;
  if (type === "RICH") return <BookOpen className={className} />;
  if (type === "DOCUMENT") return <File className={className} />;
  if (type === "QUIZ") return <ClipboardList className={className} />;
  if (type === "LIVE_SESSION") return <Radio className={className} />;
  if (type === "TEST") return <Trophy className={className} />;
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
          "group relative flex w-full items-start gap-2.5 border-l-2 py-2 pr-3 pl-2.5 text-left text-xs transition-colors",
          isSelected
            ? playerLessonActiveClass
            : "border-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground",
          isLocked && "cursor-not-allowed opacity-40",
        )}
      >
        <span className="mt-0.5 shrink-0">
          {isLocked ? (
            <Lock className="size-3.5 text-muted-foreground/70" />
          ) : isComplete ? (
            <CheckCircle2 className="size-3.5 text-primary" />
          ) : (
            <LessonTypeIcon
              type={lesson.type}
              className={cn("size-3.5", isSelected ? "text-primary" : "text-muted-foreground/60")}
            />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-xs leading-snug",
              isSelected
                ? "font-semibold text-foreground"
                : isComplete
                  ? "text-muted-foreground line-through decoration-muted-foreground/40"
                  : "text-foreground/80 group-hover:text-foreground",
            )}
          >
            {displayTitle(lesson.title, `Lesson ${ordinal}`)}
          </span>
          <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground/70">
            {duration ? <span>{duration}</span> : null}
            <span>{lesson.type.replace("_", " ")}</span>
          </span>
          {watchPct > 0 && !isComplete ? (
            <div className="mt-1.5">
              <ProgressBar value={watchPct} label={`${watchPct}% watched`} className="h-0.5" />
            </div>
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
          "group flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-muted/50",
          open && "bg-muted/40",
          hasSelected && !open && "bg-primary/[0.04]",
        )}
        aria-expanded={open}
      >
        {subject.color ? (
          <span
            className="mt-1 size-2 shrink-0 rounded-full"
            style={{ background: subject.color }}
            aria-hidden
          />
        ) : (
          <span
            className={cn(
              "mt-0.5 shrink-0 font-mono text-[10px] tabular-nums",
              hasSelected ? "text-primary" : "text-muted-foreground",
            )}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-sm font-semibold leading-snug",
              hasSelected ? "text-foreground" : "text-foreground/80 group-hover:text-foreground",
            )}
          >
            {subject.name}
          </span>
          <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {completedInSubject}/{subject.lessons.length} done
          </span>
        </span>
        <ChevronDown
          className={cn(
            "mt-0.5 size-3.5 shrink-0 text-muted-foreground/70 transition-transform duration-200",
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
