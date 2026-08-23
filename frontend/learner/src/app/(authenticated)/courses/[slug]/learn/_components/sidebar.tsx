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
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProgressBar } from "@/components/ui/progress-bar";
import type {
  ContentLesson,
  ContentSubject,
  LessonProgressRow,
} from "@/lib/api/services/course-player";
import { playerEyebrowClass, playerGoldEdgeClass } from "./player-ui";

function LessonTypeIcon({
  type,
  className,
}: {
  type: string;
  className?: string;
}) {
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

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "";
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  if (m === 0) return `${s}s`;
  return `${m}m`;
}

interface SidebarProps {
  subjects: ContentSubject[];
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
  onClose?: () => void;
  totalLessons: number;
  completedCount: number;
  courseTitle?: string;
}

interface SubjectSectionProps {
  subject: ContentSubject;
  index: number;
  progressMap: Map<string, LessonProgressRow>;
  selectedLessonId: string | null;
  onSelectLesson: (id: string) => void;
}

function SubjectSection({
  subject,
  index,
  progressMap,
  selectedLessonId,
  onSelectLesson,
}: SubjectSectionProps) {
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
  const total = subject.lessons.length;

  return (
    <div className="border-b border-border/60 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group flex w-full items-start gap-2.5 px-3 py-3 text-left transition-colors hover:bg-muted/50",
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
              hasSelected ? "text-primary" : "text-primary/50",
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
          <span className="mt-0.5 block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
            {completedInSubject}/{total} done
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

      {open && (
        <ul className="pb-1">
          {subject.lessons.map((lesson) => (
            <LessonRow
              key={lesson.lessonId}
              lesson={lesson}
              progress={progressMap.get(lesson.lessonId)}
              isSelected={lesson.lessonId === selectedLessonId}
              onSelect={() => !lesson.locked && onSelectLesson(lesson.lessonId)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

interface LessonRowProps {
  lesson: ContentLesson;
  progress: LessonProgressRow | undefined;
  isSelected: boolean;
  onSelect: () => void;
}

function LessonRow({ lesson, progress, isSelected, onSelect }: LessonRowProps) {
  const isComplete = progress?.completed === true;
  const isLocked = lesson.locked;
  const watchPct =
    lesson.duration && lesson.duration > 0 && progress?.watchedSeconds
      ? Math.min(100, Math.round((progress.watchedSeconds / lesson.duration) * 100))
      : 0;

  return (
    <li>
      <button
        type="button"
        disabled={isLocked}
        onClick={onSelect}
        aria-current={isSelected ? "true" : undefined}
        className={cn(
          "group relative flex w-full items-start gap-2.5 border-l-2 py-2 pr-3 text-left text-xs transition-colors",
          isSelected
            ? "border-primary bg-primary/8 pl-[10px] text-foreground"
            : "border-transparent pl-[10px] text-muted-foreground hover:bg-muted/50 hover:text-foreground",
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
              className={cn(
                "size-3.5",
                isSelected ? "text-primary" : "text-muted-foreground/60",
              )}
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
            {lesson.title}
          </span>

          <span className="mt-0.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-muted-foreground/60">
            {lesson.duration !== null && lesson.duration > 0 && (
              <span>{formatDuration(lesson.duration)}</span>
            )}
            <span>{lesson.type.replace("_", " ")}</span>
          </span>

          {watchPct > 0 && !isComplete && (
            <div className="mt-1.5">
              <ProgressBar
                value={watchPct}
                label={`${watchPct}% watched`}
                className="h-0.5"
              />
            </div>
          )}
        </span>
      </button>
    </li>
  );
}

function ProgressRing({ value }: { value: number }) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  const size = 40;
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
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-muted/60"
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
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[10px] font-semibold tabular-nums tracking-tight text-primary">
        {clamped}
        <span className="text-[7px] font-medium opacity-75">%</span>
      </span>
    </div>
  );
}

export function CourseSidebar({
  subjects,
  progressMap,
  selectedLessonId,
  onSelectLesson,
  onClose,
  totalLessons,
  completedCount,
  courseTitle,
}: SidebarProps) {
  const overallPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <aside className="relative flex h-full flex-col bg-card border-r border-border/80">
      <div className={playerGoldEdgeClass} aria-hidden />

      {onClose && (
        <div className="flex shrink-0 items-center justify-end border-b border-border/60 px-2 py-1 lg:hidden">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close sidebar"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="relative shrink-0 border-b border-border/80">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.06] via-transparent to-transparent"
          aria-hidden
        />

        <div className="relative px-3 py-2.5">
          <div className="flex items-center gap-2.5">
            <ProgressRing value={overallPct} />

            <div className="min-w-0 flex-1">
              <p className={playerEyebrowClass}>Curriculum</p>
              {courseTitle ? (
                <p className="mt-0.5 line-clamp-2 font-display text-[13px] font-medium leading-snug tracking-tight text-foreground">
                  {courseTitle}
                </p>
              ) : null}
            </div>
          </div>

          <div className="mt-2 space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium tabular-nums text-foreground/75">
                {completedCount} / {totalLessons} lessons
              </span>
            </div>
            <ProgressBar
              value={overallPct}
              label={`${overallPct}% complete`}
              className="h-1 rounded-full"
            />
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto" aria-label="Course curriculum">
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
    </aside>
  );
}
