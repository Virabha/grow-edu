"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  CalendarDays,
  Cast,
  Clock3,
  ExternalLink,
  History,
  Layers3,
  Link2,
  Pencil,
  Radio,
  SquarePen,
  Video,
  VideoOff,
} from "lucide-react";
import { PageLayout } from "@/components/layout/page-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { SessionFormDialog } from "@/features/batches/components/session-form-dialog";
import {
  useBatchSessions,
  useBatchSubjects,
  useBatches,
  useCancelBatchSession,
} from "@/features/batches/hooks/use-batches";
import { staffSessionJoinHref } from "@/features/batches/lib/session-join";
import type {
  BatchSession,
  BatchSubject,
} from "@/features/batches/types";
import { cn } from "@/lib/utils";

type SessionGroups = {
  today: BatchSession[];
  upcoming: BatchSession[];
  history: BatchSession[];
  cancelled: BatchSession[];
};

type ClassProvider = "JITSI" | "YOUTUBE_LIVE" | "CUSTOM_URL";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

const TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
});

function timestamp(value: string | null): number {
  if (!value) return Number.POSITIVE_INFINITY;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
}

function sameLocalDay(left: Date, right: Date): boolean {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function groupSessions(sessions: BatchSession[], now: Date): SessionGroups {
  const groups: SessionGroups = {
    today: [],
    upcoming: [],
    history: [],
    cancelled: [],
  };

  for (const session of sessions) {
    const start = session.scheduledStartAt
      ? new Date(session.scheduledStartAt)
      : null;
    const end = session.scheduledEndAt
      ? new Date(session.scheduledEndAt)
      : null;

    if (session.status === "CANCELLED") {
      groups.cancelled.push(session);
    } else if (
      session.status === "ENDED" ||
      (end && !Number.isNaN(end.getTime()) && end < now)
    ) {
      groups.history.push(session);
    } else if (
      session.status === "LIVE" ||
      (start && !Number.isNaN(start.getTime()) && sameLocalDay(start, now)) ||
      (start && end && start <= now && end >= now)
    ) {
      groups.today.push(session);
    } else {
      groups.upcoming.push(session);
    }
  }

  const ascending = (a: BatchSession, b: BatchSession) =>
    timestamp(a.scheduledStartAt) - timestamp(b.scheduledStartAt);
  const descending = (a: BatchSession, b: BatchSession) =>
    timestamp(b.scheduledStartAt) - timestamp(a.scheduledStartAt);

  groups.today.sort(ascending);
  groups.upcoming.sort(ascending);
  groups.history.sort(descending);
  groups.cancelled.sort(descending);

  return groups;
}

function liveFormatLabel(session: BatchSession): string {
  if (session.liveProvider === "YOUTUBE_LIVE") return "Live stream";
  if (session.liveProvider === "CUSTOM_URL") return "External meeting";
  return "Groedu classroom";
}

function sessionDateLabel(session: BatchSession): string {
  if (!session.scheduledStartAt) return "Time not set";
  const start = new Date(session.scheduledStartAt);
  if (Number.isNaN(start.getTime())) return "Time not set";
  return DATE_FORMATTER.format(start);
}

function sessionTimeLabel(session: BatchSession): string {
  if (!session.scheduledStartAt) return "Time not set";
  const start = new Date(session.scheduledStartAt);
  if (Number.isNaN(start.getTime())) return "Time not set";

  if (!session.scheduledEndAt) return TIME_FORMATTER.format(start);
  const end = new Date(session.scheduledEndAt);
  if (Number.isNaN(end.getTime())) return TIME_FORMATTER.format(start);

  return `${TIME_FORMATTER.format(start)} - ${TIME_FORMATTER.format(end)}`;
}

function statusVariant(
  status: BatchSession["status"],
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "LIVE") return "default";
  if (status === "CANCELLED") return "destructive";
  if (status === "SCHEDULED") return "secondary";
  return "outline";
}

function statusLabel(status: BatchSession["status"]): string {
  if (status === "LIVE") return "Live now";
  if (status === "SCHEDULED") return "Scheduled";
  if (status === "CANCELLED") return "Cancelled";
  return "Ended";
}

function SessionCard({
  session,
  subjects,
  onEdit,
  onCancel,
}: {
  session: BatchSession;
  subjects: Map<string, BatchSubject>;
  onEdit: (session: BatchSession) => void;
  onCancel: (session: BatchSession) => void;
}) {
  const subject = session.subjectId ? subjects.get(session.subjectId) : null;
  const active = session.status === "SCHEDULED" || session.status === "LIVE";
  const stream = session.liveProvider === "YOUTUBE_LIVE";
  const externalMeeting = session.liveProvider === "CUSTOM_URL";

  return (
    <Card
      className={cn(
        "overflow-hidden hover:border-border",
        session.status === "LIVE" && "border-primary/40 bg-primary/[0.025]",
        session.status === "CANCELLED" && "opacity-75",
      )}
    >
      <CardContent className="p-0">
        <div className="flex flex-col sm:flex-row sm:items-stretch">
          <div
            className={cn(
              "flex items-center gap-3 border-b bg-muted/35 px-4 py-3 sm:w-44 sm:shrink-0 sm:flex-col sm:items-start sm:justify-center sm:border-b-0 sm:border-r",
              session.status === "LIVE" && "bg-primary/10",
            )}
          >
            <div
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground shadow-sm ring-1 ring-border/70",
                session.status === "LIVE" && "text-primary ring-primary/25",
              )}
            >
              {stream ? <Cast /> : externalMeeting ? <Link2 /> : <Video />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-muted-foreground">
                {sessionDateLabel(session)}
              </p>
              <p className="mt-0.5 text-sm font-semibold">
                {sessionTimeLabel(session)}
              </p>
            </div>
          </div>

          <div className="min-w-0 flex-1 px-4 py-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="truncate text-sm font-semibold sm:text-base">
                    {session.title}
                  </h3>
                  <Badge variant={statusVariant(session.status)}>
                    {session.status === "LIVE" && (
                      <span className="mr-1 size-1.5 animate-pulse rounded-full bg-current" />
                    )}
                    {statusLabel(session.status)}
                  </Badge>
                  <Badge variant="outline">{liveFormatLabel(session)}</Badge>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {subject && (
                    <span className="inline-flex items-center gap-1">
                      <Layers3 className="size-3.5" />
                      {subject.name}
                    </span>
                  )}
                  {session.autoRecord && !stream && (
                    <span className="inline-flex items-center gap-1">
                      <Radio className="size-3.5" />
                      Automatic recording
                    </span>
                  )}
                  {session.recordingVideoId && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                      <Video className="size-3.5" />
                      Recording ready
                    </span>
                  )}
                </div>
                {session.description && (
                  <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">
                    {session.description}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                {session.joinUrl && active && (
                  <Button asChild size="sm" variant="outline">
                    <Link
                      href={staffSessionJoinHref(session.batchId, session.sessionId)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink />
                      Start class
                    </Link>
                  </Button>
                )}
                {active && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onEdit(session)}
                    >
                      <Pencil />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => onCancel(session)}
                    >
                      <VideoOff />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SessionSection({
  title,
  description,
  sessions,
  emptyText,
  subjects,
  onEdit,
  onCancel,
}: {
  title: string;
  description: string;
  sessions: BatchSession[];
  emptyText: string;
  subjects: Map<string, BatchSubject>;
  onEdit: (session: BatchSession) => void;
  onCancel: (session: BatchSession) => void;
}) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold sm:text-base">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Badge variant="secondary">{sessions.length}</Badge>
      </div>
      {sessions.length > 0 ? (
        <div className="space-y-2">
          {sessions.map((session) => (
            <SessionCard
              key={session.sessionId}
              session={session}
              subjects={subjects}
              onEdit={onEdit}
              onCancel={onCancel}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed bg-muted/15 px-4 py-6 text-center text-xs text-muted-foreground">
          {emptyText}
        </div>
      )}
    </section>
  );
}

function ClassesLoading() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-24 w-full rounded-xl" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
      <Skeleton className="h-36 w-full rounded-xl" />
      <Skeleton className="h-36 w-full rounded-xl" />
    </div>
  );
}

export function InstructorClassesPage({
  initialBatchId,
}: {
  initialBatchId?: string;
}) {
  const router = useRouter();
  const [selectedBatchId, setSelectedBatchId] = useState(initialBatchId ?? "");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogProvider, setDialogProvider] =
    useState<ClassProvider>("JITSI");
  const [editingSession, setEditingSession] = useState<BatchSession | null>(null);
  const [cancellingSession, setCancellingSession] =
    useState<BatchSession | null>(null);

  const { data: batchesData, isLoading: batchesLoading } = useBatches({
    limit: 100,
  });
  const liveBatches = useMemo(
    () =>
      (batchesData?.data ?? []).filter(
        (batch) =>
          batch.deliveryMode === "LIVE" || batch.deliveryMode === "HYBRID",
      ),
    [batchesData?.data],
  );

  useEffect(() => {
    if (batchesLoading) return;
    if (liveBatches.length === 0) {
      setSelectedBatchId("");
      return;
    }
    if (!liveBatches.some((batch) => batch.batchId === selectedBatchId)) {
      const requested = liveBatches.find(
        (batch) => batch.batchId === initialBatchId,
      );
      setSelectedBatchId(requested?.batchId ?? liveBatches[0]!.batchId);
    }
  }, [batchesLoading, initialBatchId, liveBatches, selectedBatchId]);

  const selectedBatch =
    liveBatches.find((batch) => batch.batchId === selectedBatchId) ?? null;
  const { data: subjects = [] } = useBatchSubjects(selectedBatchId || null);
  const { data: sessions = [], isLoading: sessionsLoading } = useBatchSessions(
    selectedBatchId || null,
    "LIVE",
  );
  const cancelSession = useCancelBatchSession(selectedBatchId);

  const subjectMap = useMemo(
    () => new Map(subjects.map((subject) => [subject.subjectId, subject])),
    [subjects],
  );
  const groups = useMemo(() => groupSessions(sessions, new Date()), [sessions]);
  const activeCount = groups.today.length + groups.upcoming.length;
  const historyCount = groups.history.length + groups.cancelled.length;
  const schedulingDisabled =
    !selectedBatch ||
    selectedBatch.status === "COMPLETED" ||
    selectedBatch.status === "ARCHIVED";

  function chooseBatch(batchId: string) {
    setSelectedBatchId(batchId);
    setEditingSession(null);
    setCancellingSession(null);
    router.replace(`/instructor/classes?batchId=${encodeURIComponent(batchId)}`, {
      scroll: false,
    });
  }

  function schedule(provider: ClassProvider) {
    setEditingSession(null);
    setDialogProvider(provider);
    setDialogOpen(true);
  }

  function edit(session: BatchSession) {
    setEditingSession(session);
    setDialogProvider(
      session.liveProvider === "YOUTUBE_LIVE"
        ? "YOUTUBE_LIVE"
        : session.liveProvider === "CUSTOM_URL"
          ? "CUSTOM_URL"
          : "JITSI",
    );
    setDialogOpen(true);
  }

  if (batchesLoading) {
    return (
      <PageLayout
        header="Classes"
        description="Schedule and manage every class across your assigned batches."
      >
        <ClassesLoading />
      </PageLayout>
    );
  }

  if (liveBatches.length === 0) {
    return (
      <PageLayout
        header="Classes"
        description="Schedule and manage every class across your assigned batches."
      >
        <Card>
          <EmptyState
            icon={<CalendarClock className="size-8" />}
            title="No live batches assigned"
            description="When an administrator assigns you a live or hybrid batch, you can schedule Groedu classrooms, live streams, and external meeting links here."
          />
        </Card>
      </PageLayout>
    );
  }

  return (
    <PageLayout
      header="Classes"
      description="One place to schedule, open, edit, and cancel every class in your assigned batches."
      actions={
        <Button asChild variant="outline" size="sm">
          <Link href="/instructor/batches">
            <SquarePen />
            Batch content
          </Link>
        </Button>
      }
    >
      <Card className="overflow-hidden border-primary/15 bg-gradient-to-br from-primary/[0.055] via-card to-card">
        <CardHeader className="gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CalendarClock className="size-4" />
              </span>
              Class schedule
            </CardTitle>
            <CardDescription>
              Pick a batch, then choose a Groedu classroom, live stream, or
              external meeting link.
            </CardDescription>
          </div>
          <div className="w-full sm:max-w-sm">
            <Select value={selectedBatchId} onValueChange={chooseBatch}>
              <SelectTrigger className="h-10 bg-background">
                <SelectValue placeholder="Select an assigned batch" />
              </SelectTrigger>
              <SelectContent>
                {liveBatches.map((batch) => (
                  <SelectItem key={batch.batchId} value={batch.batchId}>
                    {batch.title}
                    {(batch.status === "COMPLETED" ||
                      batch.status === "ARCHIVED") && " (completed)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 sm:grid-cols-3">
            <button
              type="button"
              disabled={schedulingDisabled}
              onClick={() => schedule("JITSI")}
              className="group flex min-h-20 items-center gap-3 rounded-xl border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.035] disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-105">
                <Video className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  Schedule Groedu classroom
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  A private room is created and records when you join.
                </span>
              </span>
            </button>
            <button
              type="button"
              disabled={schedulingDisabled}
              onClick={() => schedule("YOUTUBE_LIVE")}
              className="group flex min-h-20 items-center gap-3 rounded-xl border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.035] disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 transition-transform group-hover:scale-105 dark:text-orange-400">
                <Cast className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  Schedule live stream
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Add the broadcast link learners will watch.
                </span>
              </span>
            </button>
            <button
              type="button"
              disabled={schedulingDisabled}
              onClick={() => schedule("CUSTOM_URL")}
              className="group flex min-h-20 items-center gap-3 rounded-xl border bg-background p-3 text-left transition-colors hover:border-primary/40 hover:bg-primary/[0.035] disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 transition-transform group-hover:scale-105 dark:text-sky-400">
                <Link2 className="size-5" />
              </span>
              <span>
                <span className="block text-sm font-semibold">
                  Add external meeting link
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Use a secure link; recording stays with that provider.
                </span>
              </span>
            </button>
          </div>
          {schedulingDisabled && selectedBatch && (
            <p className="mt-2 text-xs text-muted-foreground">
              This batch is {selectedBatch.status.toLowerCase()}. Its class
              history remains available, but new classes cannot be scheduled.
            </p>
          )}
        </CardContent>
      </Card>

      {selectedBatch && (
        <div className="grid gap-2 sm:grid-cols-3">
          <Card className="hover:shadow-sm">
            <CardContent className="flex items-center gap-3 p-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CalendarDays className="size-4" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none">
                  {groups.today.length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Today</p>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-sm">
            <CardContent className="flex items-center gap-3 p-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
                <Clock3 className="size-4" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none">
                  {groups.upcoming.length}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">Upcoming</p>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-sm">
            <CardContent className="flex items-center gap-3 p-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <History className="size-4" />
              </span>
              <div>
                <p className="text-xl font-semibold leading-none">
                  {historyCount}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  History & cancelled
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {sessionsLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : (
        <Tabs defaultValue="schedule" className="min-w-0">
          <TabsList className="grid h-10 w-full grid-cols-2 sm:w-auto sm:min-w-96">
            <TabsTrigger value="schedule">
              Today & upcoming ({activeCount})
            </TabsTrigger>
            <TabsTrigger value="history">
              History & cancelled ({historyCount})
            </TabsTrigger>
          </TabsList>
          <TabsContent value="schedule" className="space-y-5">
            <SessionSection
              title="Today"
              description="Classes happening today, including anything currently live."
              sessions={groups.today}
              emptyText="No classes scheduled for today."
              subjects={subjectMap}
              onEdit={edit}
              onCancel={setCancellingSession}
            />
            <SessionSection
              title="Upcoming"
              description="Your next scheduled classes for this batch."
              sessions={groups.upcoming}
              emptyText="No upcoming classes yet. Use a schedule option above to add one."
              subjects={subjectMap}
              onEdit={edit}
              onCancel={setCancellingSession}
            />
          </TabsContent>
          <TabsContent value="history" className="space-y-5">
            <SessionSection
              title="Past classes"
              description="Completed classes and their recording status."
              sessions={groups.history}
              emptyText="Completed classes will appear here."
              subjects={subjectMap}
              onEdit={edit}
              onCancel={setCancellingSession}
            />
            <SessionSection
              title="Cancelled"
              description="Classes you cancelled remain visible for reference."
              sessions={groups.cancelled}
              emptyText="No cancelled classes."
              subjects={subjectMap}
              onEdit={edit}
              onCancel={setCancellingSession}
            />
          </TabsContent>
        </Tabs>
      )}

      {selectedBatchId && (
        <SessionFormDialog
          batchId={selectedBatchId}
          subjects={subjects}
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open);
            if (!open) setEditingSession(null);
          }}
          session={editingSession}
          defaultType="LIVE"
          defaultProvider={dialogProvider}
          liveOnly
        />
      )}

      <ConfirmDialog
        open={!!cancellingSession}
        onOpenChange={(open) => {
          if (!open) setCancellingSession(null);
        }}
        title="Cancel this class?"
        description={`Learners will no longer be able to join “${cancellingSession?.title ?? "this class"}”. The cancelled class will stay in your history.`}
        confirmText={cancelSession.isLoading ? "Cancelling..." : "Cancel class"}
        variant="destructive"
        onConfirm={() => {
          if (cancellingSession) {
            cancelSession.mutate(cancellingSession.sessionId);
          }
        }}
      />
    </PageLayout>
  );
}
