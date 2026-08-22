"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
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
import type { ContentLesson, ContentSubject, LessonProgressRow } from "@/lib/api/services/course-player";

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
  const [open, setOpen] = useState(true);

  const completedInSubject = subject.lessons.filter(
    (l) => progressMap.get(l.lessonId)?.completed === true,
  ).length;
  const total = subject.lessons.length;

  return (
    <div className="border-b border-white/5 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="group flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-white/5"
        aria-expanded={open}
      >
        <span
          className="mt-0.5 shrink-0 font-mono text-xs tabular-nums"
          style={{ color: "oklch(0.58 0.13 72 / 0.6)" }}
        >
          {String(index + 1).padStart(2, "0")}
        </span>
        <span className="flex-1 min-w-0">
          <span className="block font-display text-sm font-semibold leading-snug text-white/90 group-hover:text-white">
            {subject.name}
          </span>
          <span className="mt-0.5 block text-[10px] uppercase tracking-widest text-white/35">
            {completedInSubject}/{total} complete
          </span>
        </span>
        {open ? (
          <ChevronDown className="mt-0.5 size-3.5 shrink-0 text-white/30" />
        ) : (
          <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-white/30" />
        )}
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
        className={cn(
          "group relative flex w-full items-start gap-3 py-2.5 pl-9 pr-4 text-left transition-all duration-150",
          isSelected
            ? "bg-[oklch(0.58_0.13_72_/_0.12)]"
            : "hover:bg-white/[0.04]",
          isLocked && "cursor-not-allowed opacity-40",
        )}
        aria-current={isSelected ? "true" : undefined}
      >
        {isSelected && (
          <span
            className="absolute inset-y-0 left-0 w-0.5 rounded-full"
            style={{ background: "oklch(0.58 0.13 72)" }}
          />
        )}

        <span className="mt-0.5 shrink-0">
          {isLocked ? (
            <Lock className="size-3.5 text-white/25" />
          ) : isComplete ? (
            <CheckCircle2
              className="size-3.5"
              style={{ color: "oklch(0.72 0.17 148)" }}
            />
          ) : (
            <LessonTypeIcon
              type={lesson.type}
              className={cn(
                "size-3.5",
                isSelected ? "text-[oklch(0.78_0.14_75)]" : "text-white/40",
              )}
            />
          )}
        </span>

        <span className="flex-1 min-w-0">
          <span
            className={cn(
              "block text-xs leading-snug",
              isSelected
                ? "text-white font-medium"
                : isComplete
                  ? "text-white/50"
                  : "text-white/75",
            )}
          >
            {lesson.title}
          </span>

          <span className="mt-0.5 flex items-center gap-2">
            {lesson.duration !== null && lesson.duration > 0 && (
              <span className="text-[10px] text-white/25">
                {formatDuration(lesson.duration)}
              </span>
            )}
            <span className="text-[10px] uppercase tracking-widest text-white/20">
              {lesson.type.replace("_", " ")}
            </span>
          </span>

          {watchPct > 0 && !isComplete && (
            <div className="mt-1.5">
              <ProgressBar
                value={watchPct}
                label={`${watchPct}% watched`}
                className="h-0.5 bg-white/10"
              />
            </div>
          )}
        </span>
      </button>
    </li>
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
}: SidebarProps) {
  const overallPct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <aside
      className="flex h-full flex-col"
      style={{ background: "oklch(0.12 0.011 60)" }}
    >
      <div
        className="shrink-0 border-b px-4 py-3"
        style={{ borderColor: "oklch(1 0 0 / 0.07)" }}
      >
        <div className="flex items-center justify-between">
          <span
            className="font-display text-xs font-semibold uppercase tracking-widest"
            style={{ color: "oklch(0.58 0.13 72)" }}
          >
            Course Content
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded p-0.5 text-white/30 transition-colors hover:text-white/80 lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-widest text-white/30">
              Progress
            </span>
            <span
              className="font-mono text-[11px] font-semibold tabular-nums"
              style={{ color: "oklch(0.78 0.14 75)" }}
            >
              {overallPct}%
            </span>
          </div>
          <ProgressBar
            value={overallPct}
            label="Course progress"
            className="h-1 bg-white/10"
          />
          <p className="text-[10px] text-white/30">
            {completedCount} of {totalLessons} lessons complete
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto scrollbar-none">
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
