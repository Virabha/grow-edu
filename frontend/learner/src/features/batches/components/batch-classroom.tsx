"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarDays,
  ClipboardList,
  FileText,
  Library,
  Megaphone,
  MessageCircleQuestion,
  PlayCircle,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { subjectKind, subjectTone } from "@/components/home/course-cover";
import {
  catalogChipScrollerClass,
  catalogContainerClass,
} from "@/components/catalog/catalog-ui";
import { getApiError } from "@/lib/api/errors";
import type { BatchDetail, BatchStatus } from "@/lib/api/services/batches";
import type { ContinueLearningItem } from "@/lib/api/services/study-plan";
import {
  useBatchAnnouncements,
  useBatchDoubts,
  useBatchQuizzes,
  useBatchResources,
  useBatchSessions,
  useCreateDoubt,
  useMyBatchProgress,
} from "@/lib/hooks/use-batches";
import { useContinueLearning } from "@/lib/hooks/use-study-plan";
import {
  BatchAnnouncementsTab,
  BatchDoubtsTab,
  BatchQuizzesTab,
  BatchResourcesTab,
} from "./batch-classroom-work";
import {
  BatchRecordingsTab,
  BatchScheduleTab,
  BatchTodayTab,
} from "./batch-classroom-live";
import {
  deliveryModeLabel,
  displayTitle,
  formatSchedule,
  isPlaceholderTitle,
  isUpcoming,
  sessionIsJoinable,
} from "../lib/batch-helpers";
import { batchTabListClass, batchTabTriggerClass } from "../lib/batch-ui";
import { RecordingPlayer } from "./recording-player";

export function BatchClassroom({ batch, slug }: { batch: BatchDetail; slug: string }) {
  const enabled = batch.isEnrolled || batch.canManage;
  const { data: sessions = [] } = useBatchSessions(batch.batchId, undefined, enabled);
  const { data: announcements = [] } = useBatchAnnouncements(batch.batchId, enabled);
  const { data: resources = [] } = useBatchResources(batch.batchId, undefined, enabled);
  const { data: doubts = [] } = useBatchDoubts(batch.batchId, undefined, enabled);
  const { data: quizzes = [] } = useBatchQuizzes(batch.batchId, enabled);
  const { data: progress } = useMyBatchProgress(batch.batchId, enabled);
  const { data: continueItems = [] } = useContinueLearning(batch.isEnrolled);
  const createDoubt = useCreateDoubt(batch.batchId);
  const [doubtTitle, setDoubtTitle] = useState("");
  const [doubtBody, setDoubtBody] = useState("");
  const [playingSessionId, setPlayingSessionId] = useState<string | null>(null);

  const { liveJoinable, liveUpcoming, recordings } = useMemo(() => {
    const liveJoinable = sessions.filter((s) => s.type === "LIVE" && sessionIsJoinable(s));
    const liveUpcoming = sessions
      .filter((s) => s.type === "LIVE" && isUpcoming(s) && !sessionIsJoinable(s))
      .sort((a, b) => {
        const ta = a.scheduledStartAt ? new Date(a.scheduledStartAt).getTime() : 0;
        const tb = b.scheduledStartAt ? new Date(b.scheduledStartAt).getTime() : 0;
        return ta - tb;
      });
    const recordings = sessions
      .filter((s) => s.type === "RECORDING" || Boolean(s.recordingVideoId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { liveJoinable, liveUpcoming, recordings };
  }, [sessions]);

  async function postDoubt() {
    try {
      await createDoubt.mutateAsync({
        title: doubtTitle.trim(),
        body: doubtBody.trim(),
      });
      setDoubtTitle("");
      setDoubtBody("");
      toast.success("Doubt posted");
    } catch (err) {
      toast.error(getApiError(err, "Failed to post doubt").message);
    }
  }

  return (
    <>
      <ClassroomHeader batch={batch} />

      <section className="flex min-h-0 flex-1 flex-col overflow-hidden pt-4 pb-4 md:pt-5">
        <div className={`${catalogContainerClass} flex min-h-0 flex-1 flex-col`}>
          {batch.isEnrolled ? (
            <ClassroomSummary
              batchSlug={batch.slug}
              nextUp={
                continueItems.find((item) => item.batchId === batch.batchId) ??
                null
              }
              progress={progress ?? null}
            />
          ) : null}
          <Tabs defaultValue="today" className="flex min-h-0 flex-1 flex-col">
            <div className={`${catalogChipScrollerClass} shrink-0 border-b border-border`}>
              <TabsList className={batchTabListClass}>
                <TabsTrigger value="today" className={batchTabTriggerClass}>
                  <Radio className="size-3.5" />
                  Today
                </TabsTrigger>
                <TabsTrigger value="schedule" className={batchTabTriggerClass}>
                  <CalendarDays className="size-3.5" />
                  Schedule
                </TabsTrigger>
                <TabsTrigger value="recordings" className={batchTabTriggerClass}>
                  <Library className="size-3.5" />
                  Recordings
                </TabsTrigger>
                <TabsTrigger value="resources" className={batchTabTriggerClass}>
                  <FileText className="size-3.5" />
                  Resources
                </TabsTrigger>
                <TabsTrigger value="quizzes" className={batchTabTriggerClass}>
                  <ClipboardList className="size-3.5" />
                  Tests
                </TabsTrigger>
                <TabsTrigger value="doubts" className={batchTabTriggerClass}>
                  <MessageCircleQuestion className="size-3.5" />
                  Doubts
                </TabsTrigger>
                <TabsTrigger value="announcements" className={batchTabTriggerClass}>
                  <Megaphone className="size-3.5" />
                  News
                </TabsTrigger>
              </TabsList>
            </div>

            <BatchTodayTab
              batchId={batch.batchId}
              liveJoinable={liveJoinable}
              liveUpcoming={liveUpcoming}
            />
            <BatchScheduleTab sessions={sessions} batch={batch} />
            <BatchRecordingsTab
              recordings={recordings}
              batch={batch}
              onPlay={setPlayingSessionId}
            />
            <BatchResourcesTab resources={resources} />
            <BatchQuizzesTab quizzes={quizzes} slug={batch.slug} />
            <BatchDoubtsTab
              doubts={doubts}
              slug={slug}
              doubtTitle={doubtTitle}
              doubtBody={doubtBody}
              onTitle={setDoubtTitle}
              onBody={setDoubtBody}
              onPost={postDoubt}
              posting={createDoubt.isPending}
            />
            <BatchAnnouncementsTab announcements={announcements} />
          </Tabs>
        </div>
      </section>

      {playingSessionId ? (
        <RecordingPlayer
          batchId={batch.batchId}
          sessionId={playingSessionId}
          onClose={() => setPlayingSessionId(null)}
        />
      ) : null}
    </>
  );
}

const STATUS_LABELS: Record<BatchStatus, string> = {
  DRAFT: "Draft",
  UPCOMING: "Upcoming",
  ONGOING: "Ongoing",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

function ClassroomHeader({ batch }: { batch: BatchDetail }) {
  const blurb = batch.shortDescription?.trim() ?? "";
  const summary = [
    STATUS_LABELS[batch.status],
    deliveryModeLabel(batch.deliveryMode),
    formatSchedule(batch.startDate, batch.endDate),
  ].join(" · ");
  const detail =
    blurb.length > 0 && !isPlaceholderTitle(blurb) ? blurb : summary;

  return (
    <section style={subjectTone(subjectKind(batch.title))} className="shrink-0">
      <div className={`${catalogContainerClass} flex items-center gap-3 py-4 md:py-5`}>
        <Button variant="outline" size="icon-sm" asChild className="shrink-0 border-transparent bg-white text-(--h-night) shadow-none hover:bg-white/85 hover:text-(--h-night) dark:border-transparent dark:bg-white dark:hover:bg-white/85">
          <Link href="/my-batches" aria-label="My batches">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {batch.targetExam ?? "Your batch"}
          </p>
          <h1 className="h-display truncate text-2xl md:text-4xl">
            {batch.title}
          </h1>
          <p className="mt-0.5 truncate text-sm">{detail}</p>
        </div>
      </div>
    </section>
  );
}

type ClassroomProgress = NonNullable<
  ReturnType<typeof useMyBatchProgress>["data"]
>;

function ClassroomSummary({
  batchSlug,
  nextUp,
  progress,
}: {
  batchSlug: string;
  nextUp: ContinueLearningItem | null;
  progress: ClassroomProgress | null;
}) {
  const lessonsCompleted = progress?.lessons.completed ?? 0;
  const lessonsTotal = progress?.lessons.total ?? 0;
  const started = lessonsCompleted > 0 || nextUp?.resumed === true;
  const href =
    nextUp === null
      ? `/courses/${batchSlug}/learn`
      : `/courses/${batchSlug}/learn?lesson=${nextUp.lessonId}`;
  const nextLabel =
    nextUp === null
      ? "Open the lesson player"
      : displayTitle(nextUp.title, started ? "Your next lesson" : "Lesson 1");

  return (
    <div className="mb-5 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{nextLabel}</p>
          {lessonsTotal > 0 ? (
            <p className="mt-0.5 text-xs text-muted-foreground">
              {lessonsCompleted} of {lessonsTotal} lessons done
            </p>
          ) : null}
        </div>
        <Button asChild size="sm" className="shrink-0">
          <Link href={href}>
            <PlayCircle />
            {started ? "Continue" : "Start"}
          </Link>
        </Button>
      </div>
      {progress ? (
        <dl className="grid grid-cols-3 border-t text-sm">
          <SummaryFact
            label="Attendance"
            value={
              progress.sessions.attendancePercent === null ? "—" : `${progress.sessions.attendancePercent}%`
            }
            hint={`${progress.sessions.attended} of ${progress.sessions.liveTotal} classes`}
          />
          <SummaryFact
            label="Tests"
            value={`${progress.quizzes.attempted} of ${progress.quizzes.total}`}
            hint="attempted"
          />
          <SummaryFact
            label="Avg score"
            value={
              progress.quizzes.averageScorePercent != null
                ? `${progress.quizzes.averageScorePercent}%`
                : "—"
            }
            hint="across tests"
          />
        </dl>
      ) : null}
    </div>
  );
}

function SummaryFact({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="border-r border-border px-4 py-3 last:border-r-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
      <dd className="text-xs text-muted-foreground">{hint}</dd>
    </div>
  );
}
