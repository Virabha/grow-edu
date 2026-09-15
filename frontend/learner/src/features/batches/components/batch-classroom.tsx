"use client";

import { useMemo, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  FileText,
  Library,
  Megaphone,
  MessageCircleQuestion,
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { BackLink } from "@/components/layout/back-link";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  catalogChipClass,
  catalogChipScrollerClass,
  catalogContainerClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import { getApiError } from "@/lib/api/errors";
import type { BatchDetail } from "@/lib/api/services/batches";
import {
  useBatchAnnouncements,
  useBatchDoubts,
  useBatchQuizzes,
  useBatchResources,
  useBatchSessions,
  useCreateDoubt,
  useMyBatchProgress,
} from "@/lib/hooks/use-batches";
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
  formatSchedule,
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
      <CatalogHero
        eyebrow={batch.targetExam ?? "Your batch"}
        title={batch.title}
        subtitle={batch.shortDescription ?? undefined}
        actions={
          <>
            <span className={catalogChipClass}>{batch.status}</span>
            <span className={catalogChipClass}>
              {deliveryModeLabel(batch.deliveryMode)}
            </span>
            <span className={catalogChipClass}>
              {formatSchedule(batch.startDate, batch.endDate)}
            </span>
            <BackLink href="/my-batches">My batches</BackLink>
          </>
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {progress && batch.isEnrolled ? (
            <div className="mb-4 grid grid-cols-3 gap-2">
              <LightStat
                label="Attendance"
                value={`${progress.sessions.attendancePercent}%`}
                hint={`${progress.sessions.attended}/${progress.sessions.liveTotal}`}
              />
              <LightStat
                label="Tests"
                value={`${progress.quizzes.attempted}`}
                hint={`of ${progress.quizzes.total}`}
              />
              <LightStat
                label="Avg score"
                value={
                  progress.quizzes.averageScorePercent != null
                    ? `${progress.quizzes.averageScorePercent}%`
                    : "—"
                }
                hint="tests"
              />
            </div>
          ) : null}
          <Tabs defaultValue="today">
            <div className={catalogChipScrollerClass}>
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

function LightStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-3">
      <p className="font-mono text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 font-mono text-lg font-semibold">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
