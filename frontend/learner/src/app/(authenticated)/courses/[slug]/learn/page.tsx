"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { useBatchBySlug } from "@/lib/hooks/use-batches";
import {
  useCourseContent,
  useLessonProgress,
  useCurrentLesson,
  useRecordProgress,
} from "@/lib/hooks/use-course-player";
import type { LessonProgressRow } from "@/lib/api/services/course-player";
import {
  findResumeLessonId,
  flattenLessons,
  learnerMessage,
  type PanelId,
} from "@/features/courses/learn/lib/learn-helpers";
import { LearnShell } from "@/features/courses/learn/components/learn-shell";
import { playerShellClass } from "@/features/courses/learn/lib/player-ui";

export default function CourseLearnPage(props: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lesson?: string }>;
}) {
  const { slug } = use(props.params);
  const searchP = use(props.searchParams);
  const router = useRouter();

  const lessonIdFromUrl = searchP.lesson ?? null;

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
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

  const {
    data: lessonDetail,
    isLoading: lessonLoading,
    isError: lessonFailed,
  } = useCurrentLesson(batchId, selectedLessonId, isEnrolled);

  const lessonUnavailable =
    !contentLoading &&
    selectedLessonId !== null &&
    ((flatLessons.length > 0 && selectedLessonMeta === null) ||
      (!lessonLoading && lessonFailed));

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
      toast.error(learnerMessage(err, "We could not save your progress."));
    }
  }, [selectedLessonId, batchId, recordProgress, nextLessonMeta, navigateToLesson]);

  const totalLessons = flatLessons.length;
  const completedCount = flatLessons.filter(
    (l) => progressMap.get(l.lessonId)?.completed === true,
  ).length;

  if (batchLoading) {
    return (
      <div className={cn(playerShellClass, "items-center justify-center")}>
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!batch) {
    return (
      <div className={cn(playerShellClass, "items-center justify-center p-6")}>
        <EmptyState
          title="Course not found"
          description="This course doesn't exist or may have been removed."
          action={{ label: "Browse courses", onClick: () => router.push("/courses") }}
        />
      </div>
    );
  }

  if (!isEnrolled && pendingPaymentId) {
    return (
      <div className={cn(playerShellClass, "items-center justify-center p-6")}>
        <EmptyState
          icon={<Loader2 />}
          title={
            pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Payment under review"
              : "Payment pending"
          }
          description={
            pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Your payment proof has been submitted. Once the instructor approves it you'll get instant access."
              : "Complete your payment to unlock this course. Your progress will be saved."
          }
          action={{
            label: "Return to course page",
            onClick: () => router.push(`/courses/${slug}`),
          }}
        />
      </div>
    );
  }

  if (!isEnrolled) {
    return null;
  }

  return (
    <LearnShell
      batchId={batchId ?? ""}
      courseHref={`/courses/${slug}`}
      courseTitle={batch.title}
      content={content}
      contentLoading={contentLoading}
      progressMap={progressMap}
      selectedLessonId={selectedLessonId}
      selectedLessonMeta={selectedLessonMeta}
      lessonDetail={lessonDetail}
      lessonLoading={lessonLoading}
      lessonUnavailable={lessonUnavailable}
      resumeLessonId={resumeLessonId}
      prevLesson={prevLesson}
      nextLesson={nextLesson}
      totalLessons={totalLessons}
      completedCount={completedCount}
      sidebarCollapsed={sidebarCollapsed}
      activePanel={activePanel}
      isMarkingComplete={recordProgress.isPending}
      onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
      onSelectLesson={navigateToLesson}
      onTogglePanel={(id) => setActivePanel((prev) => (prev === id ? null : id))}
      onClosePanel={() => setActivePanel(null)}
      onMarkComplete={handleMarkComplete}
    />
  );
}
