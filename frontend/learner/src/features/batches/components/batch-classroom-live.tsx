import { Clock, PlayCircle, Radio, Video } from "lucide-react";
import { SessionJoinButton } from "@/components/batches/session-join-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SecureImage } from "@/components/ui/secure-image";
import { TabsContent } from "@/components/ui/tabs";
import type { BatchDetail, BatchSession } from "@/lib/api/services/batches";
import { CourseArchiveSection } from "./course-archive-section";
import { formatDate, formatDateTime, sessionIsJoinable } from "../lib/batch-helpers";
import { batchPanelClass, batchRowClass, batchSectionLabelClass } from "../lib/batch-ui";

function liveFormatLabel(provider: BatchSession["liveProvider"]): string {
  return provider === "YOUTUBE_LIVE" ? "Live stream" : "Hosted meeting";
}

function sessionStatusLabel(status: BatchSession["status"]): string {
  if (status === "SCHEDULED") return "Scheduled";
  if (status === "LIVE") return "Live";
  if (status === "ENDED") return "Ended";
  return "Cancelled";
}

export function BatchTodayTab({
  batchId,
  liveJoinable,
  liveUpcoming,
}: {
  batchId: string;
  liveJoinable: BatchSession[];
  liveUpcoming: BatchSession[];
}) {
  return (
    <TabsContent value="today" className={`${batchPanelClass} gap-4`}>
      {liveJoinable.length === 0 && liveUpcoming.length === 0 ? (
        <EmptyState
          title="Nothing scheduled today"
          description="Check the schedule tab for upcoming classes."
          icon={<Radio />}
        />
      ) : (
        <>
          {liveJoinable.length > 0 ? (
            <section className="space-y-3">
              <h3 className={batchSectionLabelClass}>Live now</h3>
              {liveJoinable.map((s) => (
                <article
                  key={s.sessionId}
                  className="flex flex-col gap-3 rounded-xl border-2 border-emerald-500/45 bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-display text-base font-medium">{s.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatDateTime(s.scheduledStartAt)} → {formatDateTime(s.scheduledEndAt)}
                    </p>
                    <Badge className="mt-2 bg-emerald-600">LIVE NOW</Badge>
                  </div>
                  {s.joinUrl ? (
                    <SessionJoinButton
                      batchId={batchId}
                      sessionId={s.sessionId}
                      label="Join class"
                      className="rounded-full"
                    />
                  ) : (
                    <Button disabled className="rounded-full">
                      Link pending
                    </Button>
                  )}
                </article>
              ))}
            </section>
          ) : null}
          {liveUpcoming.length > 0 ? (
            <section className="space-y-3">
              <h3 className={batchSectionLabelClass}>Upcoming</h3>
              {liveUpcoming.slice(0, 5).map((s) => (
                <article key={s.sessionId} className={batchRowClass}>
                  <div>
                    <p className="font-display text-base font-medium">{s.title}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Clock className="size-3.5" />
                      {formatDateTime(s.scheduledStartAt)}
                    </p>
                  </div>
                  <Badge variant="outline">
                    {liveFormatLabel(s.liveProvider)}
                  </Badge>
                </article>
              ))}
            </section>
          ) : null}
        </>
      )}
    </TabsContent>
  );
}

export function BatchScheduleTab({
  sessions,
  batch,
}: {
  sessions: BatchSession[];
  batch: BatchDetail;
}) {
  const live = sessions
    .filter((s) => s.type === "LIVE")
    .sort((a, b) => {
      const ta = a.scheduledStartAt ? new Date(a.scheduledStartAt).getTime() : 0;
      const tb = b.scheduledStartAt ? new Date(b.scheduledStartAt).getTime() : 0;
      return ta - tb;
    });

  return (
    <TabsContent value="schedule" className={`${batchPanelClass} gap-3`}>
      {live.length === 0 ? (
        <EmptyState
          title="No live classes scheduled"
          description="Your instructor will schedule classes here."
          icon={<Clock />}
        />
      ) : (
        live.map((s) => {
          const joinable = sessionIsJoinable(s);
          const subject = batch.subjects.find((sub) => sub.subjectId === s.subjectId);
          return (
            <article key={s.sessionId} className={`${batchRowClass} flex-col sm:flex-row`}>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  {subject?.color ? (
                    <span className="size-2.5 rounded-full" style={{ background: subject.color }} />
                  ) : null}
                  <p className="font-display text-base font-medium">{s.title}</p>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="size-3.5" />
                  {formatDateTime(s.scheduledStartAt)} → {formatDateTime(s.scheduledEndAt)}
                </p>
              </div>
              {joinable && s.joinUrl ? (
                <SessionJoinButton
                  batchId={batch.batchId}
                  sessionId={s.sessionId}
                  label="Join"
                  size="sm"
                  className="rounded-full"
                />
              ) : (
                <Badge variant="outline">{sessionStatusLabel(s.status)}</Badge>
              )}
            </article>
          );
        })
      )}
    </TabsContent>
  );
}

export function BatchRecordingsTab({
  recordings,
  batch,
  onPlay,
}: {
  recordings: BatchSession[];
  batch: BatchDetail;
  onPlay: (sessionId: string) => void;
}) {
  return (
    <TabsContent value="recordings" className={`${batchPanelClass} gap-4`}>
      {recordings.length === 0 ? (
        <EmptyState
          title="No recordings yet"
          description="Recorded lectures will appear here."
          icon={<Video />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {recordings.map((s) => {
          const subject = batch.subjects.find((sub) => sub.subjectId === s.subjectId);
          return (
            <button
              key={s.sessionId}
              type="button"
              onClick={() => onPlay(s.sessionId)}
              className="group overflow-hidden rounded-xl border border-border/80 bg-card text-left transition-all hover:-translate-y-0.5 hover:border-primary/40"
            >
              <div className="relative aspect-[16/10] w-full bg-foreground">
                {s.recordingThumbnail ? (
                  <SecureImage
                    src={s.recordingThumbnail}
                    alt={s.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-foreground via-foreground/88 to-primary/40">
                    <Video className="size-10 text-primary/50" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/20 to-transparent" />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                  <PlayCircle className="size-12 text-white" />
                </div>
                {s.recordingDurationSeconds != null ? (
                  <Badge className="absolute right-2 bottom-2 bg-black/70 text-white">
                    {Math.round(s.recordingDurationSeconds / 60)} min
                  </Badge>
                ) : null}
              </div>
              <div className="p-3.5">
                <div className="flex items-center gap-2">
                  {subject?.color ? (
                    <span className="size-2 rounded-full" style={{ background: subject.color }} />
                  ) : null}
                  <p className="font-display line-clamp-1 text-sm font-medium">{s.title}</p>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{formatDate(s.createdAt)}</p>
              </div>
            </button>
          );
        })}
        </div>
      )}
      <CourseArchiveSection batchId={batch.batchId} />
    </TabsContent>
  );
}
