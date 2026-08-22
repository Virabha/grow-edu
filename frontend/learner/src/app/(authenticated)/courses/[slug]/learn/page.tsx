"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  Layers,
  Loader2,
  MessageCircle,
  PenLine,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useBatchBySlug } from "@/lib/hooks/use-batches";
import {
  useCourseContent,
  useLessonProgress,
  useCurrentLesson,
  useRecordProgress,
} from "@/lib/hooks/use-course-player";
import { getApiError } from "@/lib/api/errors";
import type { ContentLesson, LessonProgressRow } from "@/lib/api/services/course-player";
import { CourseSidebar } from "./_components/sidebar";
import { LessonViewer } from "./_components/lesson-viewer";
import { NotesPanel, QAPanel, ResourcesPanel } from "./_components/side-panels";

type PanelId = "notes" | "qa" | "resources";

const PANEL_LABELS: Record<PanelId, { label: string; icon: React.ElementType }> = {
  notes: { label: "Notes", icon: PenLine },
  qa: { label: "Q&A", icon: MessageCircle },
  resources: { label: "Resources", icon: Download },
};

interface FlatLesson extends ContentLesson {
  subjectName: string;
}

function flattenLessons(
  content: ReturnType<typeof useCourseContent>["data"],
): FlatLesson[] {
  if (!content) return [];
  return content.flatMap((subject) =>
    subject.lessons.map((lesson) => ({
      ...lesson,
      subjectName: subject.name,
    })),
  );
}

function findResumeLessonId(
  flatLessons: FlatLesson[],
  progressMap: Map<string, LessonProgressRow>,
): string | null {
  let lastAccessed: { id: string; at: string } | null = null;
  let firstIncomplete: string | null = null;

  for (const lesson of flatLessons) {
    if (lesson.locked) continue;
    const prog = progressMap.get(lesson.lessonId);
    if (prog?.completed === true) continue;

    if (firstIncomplete === null) firstIncomplete = lesson.lessonId;

    if (prog?.lastAccessed) {
      if (
        lastAccessed === null ||
        prog.lastAccessed > lastAccessed.at
      ) {
        lastAccessed = { id: lesson.lessonId, at: prog.lastAccessed };
      }
    }
  }

  if (lastAccessed !== null) return lastAccessed.id;
  if (firstIncomplete !== null) return firstIncomplete;

  const first = flatLessons[0];
  return first?.lessonId ?? null;
}

export default function CourseLearnPage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { slug } = use(props.params);
  const searchP = use(props.searchParams);
  const router = useRouter();

  const lessonIdFromUrl = searchP.lesson ?? null;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<PanelId | null>(null);

  const { data: batch, isLoading: batchLoading } = useBatchBySlug(slug);

  const batchId = batch?.batchId ?? null;
  const isEnrolled = batch?.isEnrolled ?? false;
  const pendingPaymentId = batch?.pendingPaymentId ?? null;
  const pendingPaymentStatus = batch?.pendingPaymentStatus ?? null;

  const { data: content = [], isLoading: contentLoading } = useCourseContent(
    batchId,
    isEnrolled,
  );
  const { data: progressRows = [] } = useLessonProgress(batchId, isEnrolled);

  const progressMap = useMemo(() => {
    const map = new Map<string, LessonProgressRow>();
    for (const row of progressRows) {
      map.set(row.lessonId, row);
    }
    return map;
  }, [progressRows]);

  const flatLessons = useMemo(() => flattenLessons(content), [content]);

  const resumeLessonId = useMemo(
    () => findResumeLessonId(flatLessons, progressMap),
    [flatLessons, progressMap],
  );

  const selectedLessonId = lessonIdFromUrl ?? resumeLessonId;

  const navigateToLesson = useCallback(
    (id: string) => {
      router.push(`/courses/${slug}/learn?lesson=${id}`, { scroll: false });
      setMobileSidebarOpen(false);
    },
    [router, slug],
  );

  useEffect(() => {
    if (
      !batchLoading &&
      !contentLoading &&
      batch &&
      !isEnrolled &&
      !pendingPaymentId
    ) {
      router.replace(`/courses/${slug}`);
    }
  }, [batchLoading, contentLoading, batch, isEnrolled, pendingPaymentId, slug, router]);

  const selectedLessonMeta = useMemo(
    () => flatLessons.find((l) => l.lessonId === selectedLessonId) ?? null,
    [flatLessons, selectedLessonId],
  );

  const { data: lessonDetail, isLoading: lessonLoading } = useCurrentLesson(
    batchId,
    selectedLessonId,
    isEnrolled,
  );

  const flatUnlocked = useMemo(
    () => flatLessons.filter((l) => !l.locked),
    [flatLessons],
  );

  const currentIndex = flatUnlocked.findIndex(
    (l) => l.lessonId === selectedLessonId,
  );

  const prevLessonMeta = currentIndex > 0 ? flatUnlocked[currentIndex - 1] : null;
  const nextLessonMeta =
    currentIndex >= 0 && currentIndex < flatUnlocked.length - 1
      ? flatUnlocked[currentIndex + 1]
      : null;

  const prevLesson = prevLessonMeta
    ? { lessonId: prevLessonMeta.lessonId, title: prevLessonMeta.title }
    : null;
  const nextLesson = nextLessonMeta
    ? { lessonId: nextLessonMeta.lessonId, title: nextLessonMeta.title }
    : null;

  const recordProgress = useRecordProgress(batchId ?? "");

  const handleMarkComplete = useCallback(async () => {
    if (!selectedLessonId || !batchId) return;
    try {
      await recordProgress.mutateAsync({
        lessonId: selectedLessonId,
        completed: true,
      });
      toast.success("Marked as complete");
      if (nextLessonMeta) {
        navigateToLesson(nextLessonMeta.lessonId);
      }
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }, [selectedLessonId, batchId, recordProgress, nextLessonMeta, navigateToLesson]);

  const totalLessons = flatLessons.length;
  const completedCount = flatLessons.filter(
    (l) => progressMap.get(l.lessonId)?.completed === true,
  ).length;

  const togglePanel = (id: PanelId) => {
    setActivePanel((prev) => (prev === id ? null : id));
  };

  if (batchLoading) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] items-center justify-center p-8 text-center">
        <div>
          <p className="font-display text-xl text-foreground/60">
            Course not found
          </p>
          <Button
            variant="link"
            onClick={() => router.push("/courses")}
            className="mt-2"
          >
            Browse courses
          </Button>
        </div>
      </div>
    );
  }

  if (!isEnrolled && pendingPaymentId) {
    return (
      <div className="flex h-[calc(100dvh-4rem)] items-center justify-center p-8 text-center">
        <div className="max-w-sm">
          <div
            className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full"
            style={{ background: "oklch(0.58 0.13 72 / 0.12)" }}
          >
            <Loader2
              className="size-8"
              style={{ color: "oklch(0.78 0.14 75)" }}
            />
          </div>
          <h1 className="font-display text-2xl font-semibold">
            Payment {pendingPaymentStatus === "PROOF_UPLOADED" ? "under review" : "pending"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            {pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Your payment proof has been submitted. Once the instructor approves it you'll get instant access."
              : "Complete your payment to unlock this course. Your progress will be saved."}
          </p>
          <Button
            className="mt-6 w-full"
            onClick={() => router.push(`/courses/${slug}`)}
          >
            Return to course page
          </Button>
        </div>
      </div>
    );
  }

  if (!isEnrolled) {
    return null;
  }

  return (
    <div
      className="flex h-[calc(100dvh-4rem)] overflow-hidden"
      style={{ background: "oklch(0.08 0.009 60)" }}
    >
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className={cn(
          "fixed inset-y-0 left-0 top-16 z-50 transition-transform duration-300 lg:relative lg:top-0 lg:z-auto lg:translate-x-0 lg:transition-none",
          "flex flex-col",
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full",
          sidebarCollapsed ? "lg:w-0 lg:opacity-0" : "w-[320px]",
        )}
        aria-hidden={sidebarCollapsed && !mobileSidebarOpen}
      >
        {(!sidebarCollapsed || mobileSidebarOpen) && (
          <div className="h-full w-[320px] flex-shrink-0 overflow-hidden">
            <CourseSidebar
              subjects={content}
              progressMap={progressMap}
              selectedLessonId={selectedLessonId}
              onSelectLesson={navigateToLesson}
              onClose={() => setMobileSidebarOpen(false)}
              totalLessons={totalLessons}
              completedCount={completedCount}
            />
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <div
          className="flex shrink-0 items-center justify-between border-b px-3 py-2"
          style={{
            background: "oklch(0.10 0.01 60)",
            borderColor: "oklch(1 0 0 / 0.07)",
          }}
        >
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 hidden lg:flex text-white/40 hover:text-white/80"
              onClick={() => setSidebarCollapsed((v) => !v)}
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
              className="size-8 lg:hidden text-white/40 hover:text-white/80"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open curriculum"
            >
              <Layers className="size-4" />
            </Button>

            {selectedLessonMeta && (
              <div className="min-w-0">
                <p className="truncate text-xs text-white/40">
                  {selectedLessonMeta.subjectName}
                </p>
                <p className="truncate text-sm font-medium text-white/80">
                  {selectedLessonMeta.title}
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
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
                  onClick={() => togglePanel(id)}
                  className={cn(
                    "h-8 gap-1.5 px-2 text-xs transition-colors",
                    isActive
                      ? "text-white bg-white/10"
                      : "text-white/40 hover:text-white/80",
                  )}
                  aria-pressed={isActive}
                >
                  <Icon className="size-3.5" />
                  <span className="hidden sm:inline">{entry.label}</span>
                </Button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div className={cn("flex min-w-0 flex-1 flex-col", activePanel && "hidden sm:flex")}>
            {contentLoading ? (
              <div className="flex flex-1 items-center justify-center">
                <Loader2 className="size-8 animate-spin text-white/20" />
              </div>
            ) : (
              <LessonViewer
                batchId={batchId ?? ""}
                lesson={lessonLoading ? null : lessonDetail ?? null}
                lessonMeta={selectedLessonMeta}
                progress={
                  selectedLessonId
                    ? progressMap.get(selectedLessonId)
                    : undefined
                }
                prevLesson={prevLesson}
                nextLesson={nextLesson}
                onNavigate={navigateToLesson}
                onMarkComplete={handleMarkComplete}
                isMarkingComplete={recordProgress.isPending}
              />
            )}
          </div>

          {activePanel && (
            <div
              className={cn(
                "flex h-full flex-col overflow-hidden border-l",
                "w-full sm:w-[22rem] shrink-0",
              )}
              style={{
                background: "var(--background)",
                borderColor: "var(--border)",
              }}
            >
              <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {PANEL_LABELS[activePanel]?.label}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-7"
                  onClick={() => setActivePanel(null)}
                  aria-label="Close panel"
                >
                  <X className="size-3.5" />
                </Button>
              </div>

              <div className="flex-1 overflow-hidden">
                {activePanel === "notes" && batchId && selectedLessonId && (
                  <NotesPanel batchId={batchId} lessonId={selectedLessonId} />
                )}
                {activePanel === "qa" && batchId && (
                  <QAPanel batchId={batchId} />
                )}
                {activePanel === "resources" && batchId && (
                  <ResourcesPanel batchId={batchId} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
