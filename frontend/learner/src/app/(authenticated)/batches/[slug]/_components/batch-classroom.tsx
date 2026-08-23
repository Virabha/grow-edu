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
  Radio,
} from "lucide-react";
import { toast } from "sonner";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  catalogChipScrollerClass,
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogGlassPillClass,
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
  useRecordAttendance,
} from "@/lib/hooks/use-batches";
import { cn } from "@/lib/utils";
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
  catalogHeroImage,
  deliveryModeLabel,
  formatDate,
  isUpcoming,
  sessionIsJoinable,
} from "./batch-helpers";
import { batchGlassCardClass, batchTabListClass, batchTabTriggerClass } from "./batch-ui";
import { RecordingPlayer } from "./recording-player";

export function BatchClassroom({ batch, slug }: { batch: BatchDetail; slug: string }) {
  const enabled = batch.isEnrolled || batch.canManage;
  const { data: sessions = [] } = useBatchSessions(batch.batchId, undefined, enabled);
  const { data: announcements = [] } = useBatchAnnouncements(batch.batchId, enabled);
  const { data: resources = [] } = useBatchResources(batch.batchId, undefined, enabled);
  const { data: doubts = [] } = useBatchDoubts(batch.batchId, undefined, enabled);
  const { data: quizzes = [] } = useBatchQuizzes(batch.batchId, enabled);
  const { data: progress } = useMyBatchProgress(batch.batchId, enabled);
  const recordAttendance = useRecordAttendance(batch.batchId);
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
      .filter((s) => s.type === "RECORDING")
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return { liveJoinable, liveUpcoming, recordings };
  }, [sessions]);

  const heroImage = catalogHeroImage(batch.bannerImage || batch.thumbnail);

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
        image={heroImage}
        actions={
          <>
            <span className={catalogGlassPillClass}>{batch.status}</span>
            <span className={catalogGlassPillClass}>
              {deliveryModeLabel(batch.deliveryMode)}
            </span>
            <span className={catalogGlassPillClass}>
              {formatDate(batch.startDate)} – {formatDate(batch.endDate)}
            </span>
            <Button asChild size="lg" variant="outline" className={catalogDarkOutlineClass}>
              <Link href="/my-batches">
                <ArrowLeft className="size-3.5" />
                My batches
              </Link>
            </Button>
          </>
        }
        aside={
          progress && batch.isEnrolled ? (
            <div className={cn(batchGlassCardClass, "grid grid-cols-3 divide-x divide-background/15")}>
              <Stat label="Attendance" value={`${progress.sessions.attendancePercent}%`} hint={`${progress.sessions.attended}/${progress.sessions.liveTotal} live`} />
              <Stat label="Tests" value={`${progress.quizzes.attempted}`} hint={`of ${progress.quizzes.total} attempted`} />
              <Stat
                label="Avg score"
                value={
                  progress.quizzes.averageScorePercent != null
                    ? `${progress.quizzes.averageScorePercent}%`
                    : "—"
                }
                hint="across tests"
              />
            </div>
          ) : null
        }
      />

      <section className={catalogSectionClass}>
        <div className={catalogContainerClass}>
          {progress && batch.isEnrolled ? (
            <div className="mb-4 grid grid-cols-3 gap-3 lg:hidden">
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
              liveJoinable={liveJoinable}
              liveUpcoming={liveUpcoming}
              onJoin={(sessionId) => recordAttendance.mutate({ sessionId })}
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

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="px-4 py-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-background/60">
        {label}
      </p>
      <p className="font-display mt-1 text-xl font-medium text-background">{value}</p>
      <p className="mt-0.5 text-xs text-background/65">{hint}</p>
    </div>
  );
}

function LightStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border/80 bg-card px-3 py-3.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
        {label}
      </p>
      <p className="font-display mt-1 text-lg font-medium">{value}</p>
      <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
