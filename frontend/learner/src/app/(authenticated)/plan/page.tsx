"use client";

import {
  Suspense,
  useRef,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Play,
  PlayCircle,
} from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useStudyPlan, useContinueLearning } from "@/lib/hooks/use-study-plan";
import { useLectureSummary } from "@/lib/hooks/use-lecture-summary";
import { useCurrentLesson } from "@/lib/hooks/use-course-player";
import type {
  VideoPlayerProps,
  VideoPlayerHandle,
} from "@/components/player/video-player";
import type {
  StudyPlanItem,
  StudyPlanInputs,
  LectureSummary,
  ContinueLearningItem,
} from "@/lib/api/services/study-plan";

const DynamicPlayer = dynamic(
  () => import("@/components/player/video-player"),
  {
    ssr: false,
    loading: () => (
      <div className="aspect-video w-full animate-pulse rounded-xl bg-black/60" />
    ),
  },
) as ForwardRefExoticComponent<VideoPlayerProps & RefAttributes<VideoPlayerHandle>>;

function formatSeconds(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m)}:${String(s).padStart(2, "0")}`;
}

const KIND_LABELS: Record<string, string> = {
  REVIEW: "Review",
  WEAK_TOPIC: "Weak Topic",
  NEW_LESSON: "New Lesson",
  REVISION: "Revision",
};

type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

const KIND_VARIANT: Record<string, BadgeVariant> = {
  REVIEW: "secondary",
  WEAK_TOPIC: "destructive",
  NEW_LESSON: "default",
  REVISION: "outline",
};

function PlanItemRow({ item }: { item: StudyPlanItem }) {
  const variant: BadgeVariant = KIND_VARIANT[item.kind] ?? "secondary";
  return (
    <div className="flex items-start gap-3 border-b border-border/60 py-3 last:border-0">
      <Badge variant={variant} className="mt-0.5 shrink-0 text-[10px]">
        {KIND_LABELS[item.kind] ?? item.kind}
      </Badge>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium leading-snug">{item.title}</p>
        <p className="text-xs text-muted-foreground">{item.rationale}</p>
      </div>
      <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
        <Clock className="size-3" />
        {item.durationMinutes} min
      </span>
    </div>
  );
}

function PlanInputsRow({ inputs }: { inputs: StudyPlanInputs }) {
  const stats: { label: string; value: string }[] = [
    { label: "Available", value: `${inputs.availableMinutesPerDay} min/day` },
    { label: "Weak topics", value: String(inputs.weakTopicCount) },
    { label: "Reviews due", value: String(inputs.reviewItemsDue) },
    { label: "Upcoming tests", value: String(inputs.upcomingTestCount) },
  ];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
      {stats.map((s) => (
        <span key={s.label} className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground/80">{s.value}</span>{" "}
          {s.label}
        </span>
      ))}
    </div>
  );
}

function SummaryPanel({
  summary,
  onChapterClick,
}: {
  summary: LectureSummary;
  onChapterClick: (seconds: number) => void;
}) {
  const hasKeyPoints = summary.keyPoints !== null && summary.keyPoints.length > 0;
  const hasChapters = summary.chapters !== null && summary.chapters.length > 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Lecture Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {summary.summary !== null && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {summary.summary}
          </p>
        )}

        {hasKeyPoints && summary.keyPoints !== null && (
          <div>
            <p className="mb-2 text-sm font-medium">Key Points</p>
            <ul className="space-y-1.5">
              {summary.keyPoints.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        )}

        {hasChapters && summary.chapters !== null && (
          <div>
            <p className="mb-2 text-sm font-medium">Chapters</p>
            <ul className="space-y-0.5">
              {summary.chapters.map((chapter, idx) => (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => onChapterClick(chapter.startSeconds)}
                    className="flex w-full items-center gap-3 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-accent"
                  >
                    <span className="shrink-0 font-mono text-xs text-primary">
                      {formatSeconds(chapter.startSeconds)}
                    </span>
                    <span className="text-foreground/80">{chapter.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ContinueLearningList({
  items,
  activeBatchId,
  activeLessonId,
  onSelect,
}: {
  items: ContinueLearningItem[];
  activeBatchId: string | null;
  activeLessonId: string | null;
  onSelect: (item: ContinueLearningItem) => void;
}) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="Nothing in progress"
        description="Start a lesson from one of your batches."
      />
    );
  }
  return (
    <ul className="divide-y divide-border/60">
      {items.map((item) => {
        const isActive =
          item.batchId === activeBatchId && item.lessonId === activeLessonId;
        return (
          <li key={`${item.batchId}-${item.lessonId}`}>
            <button
              type="button"
              onClick={() => onSelect(item)}
              className={cn(
                "flex w-full items-center gap-2.5 py-2.5 text-left transition-colors hover:text-primary",
                isActive && "text-primary",
              )}
            >
              {item.completed ? (
                <CheckCircle2 className="size-4 shrink-0 text-primary" />
              ) : (
                <PlayCircle className="size-4 shrink-0 text-muted-foreground" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.title}</p>
                <p className="text-[11px] text-muted-foreground">
                  {item.batchTitle}
                  {item.positionSeconds > 0
                    ? ` · ${formatSeconds(item.positionSeconds)}`
                    : ""}
                </p>
              </div>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PlanContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batchId");
  const lessonId = searchParams.get("lessonId");

  const playerRef = useRef<VideoPlayerHandle>(null);

  const { data: plan, isLoading: planLoading } = useStudyPlan();
  const { data: continueItems, isLoading: continueLoading } = useContinueLearning();
  const { data: lesson, isLoading: lessonLoading } = useCurrentLesson(
    batchId,
    lessonId,
    batchId !== null && lessonId !== null,
  );
  const { data: summary } = useLectureSummary(lessonId);

  const hasLesson = batchId !== null && lessonId !== null;

  const handleSelectLesson = (item: ContinueLearningItem) => {
    const params = new URLSearchParams({
      batchId: item.batchId,
      lessonId: item.lessonId,
    });
    router.push(`/plan?${params.toString()}`);
  };

  const handleChapterClick = (startSeconds: number) => {
    playerRef.current?.seek(startSeconds);
  };

  const readySummary =
    summary !== null && summary !== undefined && summary.status === "READY"
      ? summary
      : null;

  return (
    <PageLayout
      header="Today's Plan"
      subtitle="Study"
      description="Your personalised daily study plan, generated from your progress and goals."
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-1">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Daily Plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {planLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-14 w-full" />
                  ))}
                </div>
              ) : plan === null || plan === undefined ? (
                <EmptyState
                  title="No plan yet"
                  description="A study plan will appear here once generated."
                />
              ) : (
                <>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {plan.summary}
                  </p>
                  <PlanInputsRow inputs={plan.inputs} />
                  <div className="pt-2">
                    {plan.items.map((item, idx) => (
                      <PlanItemRow key={idx} item={item} />
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Pick up where you left off</CardTitle>
            </CardHeader>
            <CardContent>
              {continueLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <ContinueLearningList
                  items={continueItems ?? []}
                  activeBatchId={batchId}
                  activeLessonId={lessonId}
                  onSelect={handleSelectLesson}
                />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          {!hasLesson ? (
            <EmptyState
              icon={<Play className="size-5" />}
              title="Select a lesson"
              description="Choose a lesson from the list on the left to start studying."
              className="min-h-[300px]"
            />
          ) : (
            <>
              {lessonLoading ? (
                <Skeleton className="aspect-video w-full rounded-xl" />
              ) : lesson !== undefined && lesson !== null && lesson.playbackUrl !== null ? (
                <DynamicPlayer
                  ref={playerRef}
                  src={lesson.playbackUrl}
                  batchId={batchId ?? undefined}
                  lessonId={lessonId ?? undefined}
                  className="rounded-xl"
                />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-xl border border-border bg-muted text-sm text-muted-foreground">
                  Video not available for this lesson.
                </div>
              )}

              {lesson !== null && lesson !== undefined && (
                <div>
                  <h2 className="font-display text-lg font-medium leading-snug">
                    {lesson.title}
                  </h2>
                </div>
              )}

              {readySummary !== null && (
                <SummaryPanel
                  summary={readySummary}
                  onChapterClick={handleChapterClick}
                />
              )}
            </>
          )}
        </div>
      </div>
    </PageLayout>
  );
}

function PlanPageLoader() {
  return (
    <PageLayout header="Today's Plan" subtitle="Study">
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <Skeleton className="aspect-video w-full rounded-xl" />
        </div>
      </div>
    </PageLayout>
  );
}

export default function PlanPage() {
  return (
    <Suspense fallback={<PlanPageLoader />}>
      <PlanContent />
    </Suspense>
  );
}
