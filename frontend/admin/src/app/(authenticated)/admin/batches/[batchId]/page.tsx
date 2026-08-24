"use client";

import Link from "next/link";
import { use, useCallback, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { SecureImage } from "@/components/ui/secure-image";
import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  ClipboardList,
  FileQuestion,
  FileText,
  Layers,
  Megaphone,
  MessageCircleQuestion,
  MoreHorizontal,
  Pencil,
  Pin,
  PlayCircle,
  Plus,
  Radio,
  Search,
  Trash2,
  UserPlus,
  Users,
  Video,
  ExternalLink,
} from "lucide-react";
import {
  useBatch,
  useBatchAnalytics,
  useBatchAnnouncements,
  useBatchDoubts,
  useBatchEnrollments,
  useBatchQuizzes,
  useBatchResources,
  useBatchSessions,
  useBatchSubjects,
  useDeleteBatchAnnouncement,
  useDeleteBatchDoubt,
  useDeleteBatchQuiz,
  useDeleteBatchResource,
  useDeleteBatchSession,
  useDeleteBatchSubject,
  useRemoveBatchEnrollment,
} from "@/features/batches/hooks/use-batches";
import { SubjectFormDialog } from "@/features/batches/components/subject-form-dialog";
import { SessionFormDialog } from "@/features/batches/components/session-form-dialog";
import { EnrollStudentsDialog } from "@/features/batches/components/enroll-students-dialog";
import { ResourceFormDialog } from "@/features/batches/components/resource-form-dialog";
import { QuizFormDialog } from "@/features/batches/components/quiz-form-dialog";
import { AnnouncementFormDialog } from "@/features/batches/components/announcement-form-dialog";
import { useAuthStore } from "@/lib/store/auth-store";
import { formatSchedule } from "@/lib/format";
import { staffSessionJoinHref } from "@/features/batches/lib/session-join";
import type {
  BatchAnnouncement,
  BatchDoubt,
  BatchEnrollment,
  BatchQuiz,
  BatchResource,
  BatchResourceType,
  BatchSession,
  BatchSubject,
} from "@/features/batches/types";

const SESSION_STATUS_TONE: Record<string, string> = {
  SCHEDULED: "bg-amber-500",
  LIVE: "bg-emerald-600",
  ENDED: "bg-zinc-500",
  CANCELLED: "bg-red-500",
};

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatCard({
  label,
  value,
  tone,
  small,
  progress,
}: {
  label: string;
  value: string | number;
  tone?: "badge";
  small?: boolean;
  progress?: number;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      {tone === "badge" ? (
        <Badge className="mt-1.5">{value}</Badge>
      ) : (
        <p
          className={
            small
              ? "mt-1 text-xs font-medium leading-tight text-foreground"
              : "mt-1 text-sm font-medium leading-tight text-foreground"
          }
        >
          {value}
        </p>
      )}
      {progress !== undefined && (
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
    </div>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-sm font-medium tracking-tight text-foreground">
          {title}
        </h2>
        {description ? (
          <p className="text-xs text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  );
}

export default function AdminBatchDetailPage(props: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = use(props.params);
  const { user } = useAuthStore();
  const isAdmin = user?.role === "PLATFORM_ADMIN";
  const { data: batch, isLoading } = useBatch(batchId);
  const { data: subjects = [] } = useBatchSubjects(batchId);
  const { data: sessions = [] } = useBatchSessions(batchId);
  const [enrollmentSearch, setEnrollmentSearch] = useState("");
  const { data: enrollmentsData } = useBatchEnrollments(batchId, {
    search: enrollmentSearch || undefined,
    limit: 50,
  });
  const { data: announcements = [] } = useBatchAnnouncements(batchId);
  const { data: resources = [] } = useBatchResources(batchId);
  const { data: doubts = [] } = useBatchDoubts(batchId);
  const { data: quizzes = [] } = useBatchQuizzes(batchId);
  const { data: analytics } = useBatchAnalytics(batchId);

  const deleteSubject = useDeleteBatchSubject(batchId);
  const deleteSession = useDeleteBatchSession(batchId);
  const removeEnrollment = useRemoveBatchEnrollment(batchId);
  const deleteAnnouncement = useDeleteBatchAnnouncement(batchId);
  const deleteResource = useDeleteBatchResource(batchId);
  const deleteDoubt = useDeleteBatchDoubt(batchId);
  const deleteQuiz = useDeleteBatchQuiz(batchId);

  const [subjectFormOpen, setSubjectFormOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<BatchSubject | null>(null);
  const [sessionFormOpen, setSessionFormOpen] = useState(false);
  const [sessionDefaultType, setSessionDefaultType] = useState<
    "LIVE" | "RECORDING"
  >("LIVE");
  const [editingSession, setEditingSession] = useState<BatchSession | null>(null);
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [announceFormOpen, setAnnounceFormOpen] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] =
    useState<BatchAnnouncement | null>(null);

  const [confirmSubjectDelete, setConfirmSubjectDelete] =
    useState<BatchSubject | null>(null);
  const [confirmSessionDelete, setConfirmSessionDelete] =
    useState<BatchSession | null>(null);
  const [confirmEnrollmentRemove, setConfirmEnrollmentRemove] =
    useState<BatchEnrollment | null>(null);
  const [confirmAnnouncementDelete, setConfirmAnnouncementDelete] =
    useState<BatchAnnouncement | null>(null);
  const [resourceFormOpen, setResourceFormOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<BatchResource | null>(null);
  const [resourceDefaultType, setResourceDefaultType] =
    useState<BatchResourceType>("NOTES");
  const [confirmResourceDelete, setConfirmResourceDelete] =
    useState<BatchResource | null>(null);
  const [quizFormOpen, setQuizFormOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<BatchQuiz | null>(null);
  const [confirmQuizDelete, setConfirmQuizDelete] = useState<BatchQuiz | null>(null);
  const [confirmDoubtDelete, setConfirmDoubtDelete] = useState<BatchDoubt | null>(null);

  const openSubject = useCallback((s: BatchSubject | null) => {
    setEditingSubject(s);
    setSubjectFormOpen(true);
  }, []);

  const openSession = useCallback(
    (s: BatchSession | null, t: "LIVE" | "RECORDING" = "LIVE") => {
      setEditingSession(s);
      setSessionDefaultType(t);
      setSessionFormOpen(true);
    },
    []
  );

  if (isLoading) {
    return (
      <PageLayout header="Loading batch…">
        <div className="mx-auto w-full max-w-5xl space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-12 w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </PageLayout>
    );
  }

  if (!batch) {
    return (
      <PageLayout header="Not found">
        <EmptyState
          title="Batch not found"
          description="It may have been deleted."
        />
      </PageLayout>
    );
  }

  const enrollments = enrollmentsData?.data ?? [];

  return (
    <PageLayout
      header={batch.title}
      description="Manage cohort content, enrollments, and learner activity."
      actions={
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button asChild variant="outline" size="sm" className="h-9 gap-1.5">
            <Link href="/admin/courses">
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">All courses</span>
              <span className="sm:hidden">Back</span>
            </Link>
          </Button>
          <Button asChild size="sm" className="h-9 gap-1.5">
            <Link href={`/admin/courses/${batchId}/edit`}>
              <Pencil className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">Edit course</span>
              <span className="sm:hidden">Edit</span>
            </Link>
          </Button>
        </div>
      }
    >
      <div className="mx-auto w-full max-w-5xl min-w-0 space-y-3 sm:space-y-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <StatCard label="Status" value={batch.status} tone="badge" />
        <StatCard
          label="Window"
          value={formatSchedule(batch.startDate, batch.endDate)}
          small
        />
        <StatCard
          label="Enrolled"
          value={`${enrollmentsData?.pagination.total ?? 0}${
            batch.capacity ? ` / ${batch.capacity}` : ""
          }`}
          progress={
            batch.capacity
              ? Math.min(
                  100,
                  ((enrollmentsData?.pagination.total ?? 0) / batch.capacity) *
                    100,
                )
              : undefined
          }
        />
        <StatCard
          label="Price"
          value={
            batch.price === 0
              ? "Free"
              : `${batch.currency} ${batch.price.toFixed(0)}`
          }
        />
        <StatCard
          label="Revenue"
          value={`${batch.currency} ${(
            (enrollmentsData?.pagination.total ?? 0) * batch.price
          ).toLocaleString()}`}
        />
        <StatCard label="Sessions" value={sessions.length} />
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <Tabs defaultValue="content" className="w-full">
            <div className="border-b border-border px-3 pt-3 sm:px-4 md:px-5">
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
                <TabsTrigger value="content" className="h-9 gap-1.5">
                  <Layers className="size-3.5 shrink-0" />
                  Content
                </TabsTrigger>
                <TabsTrigger value="analytics" className="h-9 gap-1.5">
                  <BarChart3 className="size-3.5 shrink-0" />
                  Analytics
                </TabsTrigger>
                <TabsTrigger value="resources" className="h-9 gap-1.5">
                  <FileText className="size-3.5 shrink-0" />
                  Resources
                </TabsTrigger>
                <TabsTrigger value="quizzes" className="h-9 gap-1.5">
                  <ClipboardList className="size-3.5 shrink-0" />
                  Quizzes
                </TabsTrigger>
                <TabsTrigger value="doubts" className="h-9 gap-1.5">
                  <MessageCircleQuestion className="size-3.5 shrink-0" />
                  Doubts
                </TabsTrigger>
                <TabsTrigger value="enrollments" className="h-9 gap-1.5">
                  <Users className="size-3.5 shrink-0" />
                  Enrollments
                </TabsTrigger>
                <TabsTrigger value="announcements" className="h-9 gap-1.5">
                  <Megaphone className="size-3.5 shrink-0" />
                  Announcements
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="p-3 sm:p-4 md:p-5">

        {/* ─── Content tab (subjects + sessions) ───────────────────────── */}
        <TabsContent value="content" className="mt-0 space-y-6">
          <section>
            <SectionHeader
              title="Subjects"
              description="Group sessions by topic."
              action={
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9 shrink-0"
                  aria-label="Add subject"
                  title="Add subject"
                  onClick={() => openSubject(null)}
                >
                  <Plus />
                </Button>
              }
            />
            {subjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">No subjects yet.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {subjects.map((s) => (
                  <div
                    key={s.subjectId}
                    className="group flex min-w-0 max-w-full items-center gap-2 rounded-full border border-border bg-background py-1 pl-3 pr-1"
                  >
                    {s.color && (
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: s.color }}
                      />
                    )}
                    <span className="truncate text-sm font-medium">{s.name}</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-9 shrink-0"
                          aria-label={`Actions for ${s.name}`}
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openSubject(s)}>
                          <Pencil className="size-3.5 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => setConfirmSubjectDelete(s)}
                        >
                          <Trash2 className="size-3.5 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionHeader
              title="Sessions"
              description="Live classes and recordings for enrolled students."
              action={
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0"
                      aria-label="Add session"
                      title="Add session"
                    >
                      <Plus />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => openSession(null, "LIVE")}>
                      <Radio className="size-3.5 mr-2" />
                      Schedule live
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => openSession(null, "RECORDING")}>
                      <Video className="size-3.5 mr-2" />
                      Add recording
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              }
            />
            {sessions.length === 0 ? (
              <EmptyState
                title="No sessions yet"
                description="Schedule a live class or upload a recording."
                icon={<PlayCircle className="h-10 w-10" />}
              />
            ) : (
              <>
                <div className="space-y-2 md:hidden">
                  {sessions.map((s) => (
                    <div
                      key={s.sessionId}
                      className="rounded-xl border border-border bg-background p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium">{s.title}</p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {s.type === "LIVE"
                              ? formatDateTime(s.scheduledStartAt)
                              : formatDateTime(s.createdAt)}
                          </p>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <Badge variant="outline">{s.type}</Badge>
                            <Badge className={SESSION_STATUS_TONE[s.status] ?? "bg-zinc-500"}>
                              {s.status}
                            </Badge>
                          </div>
                        </div>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="size-9 shrink-0">
                              <MoreHorizontal className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {s.type === "LIVE" && s.joinUrl && (
                              <DropdownMenuItem asChild>
                                <Link
                                  href={staffSessionJoinHref(batchId, s.sessionId)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <ExternalLink className="size-3.5 mr-2" />
                                  Start class
                                </Link>
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => openSession(s, s.type)}>
                              <Pencil className="size-3.5 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-destructive"
                              onClick={() => setConfirmSessionDelete(s)}
                            >
                              <Trash2 className="size-3.5 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden min-w-0 overflow-x-auto md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Title</TableHead>
                        <TableHead className="text-xs">Type</TableHead>
                        <TableHead className="hidden text-xs lg:table-cell">When</TableHead>
                        <TableHead className="hidden text-xs xl:table-cell">Subject</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-right text-xs">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sessions.map((s) => (
                        <TableRow key={s.sessionId}>
                          <TableCell className="max-w-[12rem] font-medium">
                            <span className="line-clamp-1">{s.title}</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{s.type}</Badge>
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground lg:table-cell">
                            {s.type === "LIVE"
                              ? formatDateTime(s.scheduledStartAt)
                              : formatDateTime(s.createdAt)}
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground xl:table-cell">
                            {subjects.find((sub) => sub.subjectId === s.subjectId)?.name ??
                              "—"}
                          </TableCell>
                          <TableCell>
                            <Badge className={SESSION_STATUS_TONE[s.status] ?? "bg-zinc-500"}>
                              {s.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="size-9">
                                  <MoreHorizontal className="size-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {s.type === "LIVE" && s.joinUrl && (
                                  <DropdownMenuItem asChild>
                                    <Link
                                      href={staffSessionJoinHref(batchId, s.sessionId)}
                                      target="_blank"
                                      rel="noreferrer"
                                    >
                                      <ExternalLink className="size-3.5 mr-2" />
                                      Start class
                                    </Link>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem onClick={() => openSession(s, s.type)}>
                                  <Pencil className="size-3.5 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-destructive"
                                  onClick={() => setConfirmSessionDelete(s)}
                                >
                                  <Trash2 className="size-3.5 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </section>
        </TabsContent>

        {/* ─── Enrollments tab ─────────────────────────────────────────── */}
        <TabsContent value="enrollments" className="mt-0 space-y-3">
          <SectionHeader
            title="Students"
            description="Search enrolled learners or add new ones."
            action={
              isAdmin ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9 shrink-0"
                  aria-label="Enroll students"
                  title="Enroll students"
                  onClick={() => setEnrollOpen(true)}
                >
                  <UserPlus />
                </Button>
              ) : undefined
            }
          />
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search students…"
              value={enrollmentSearch}
              onChange={(e) => setEnrollmentSearch(e.target.value)}
              className="h-9 pl-8 text-sm"
            />
          </div>
          {enrollments.length === 0 ? (
            <EmptyState
              title="No students enrolled"
              description="Add students by email to give them access."
              icon={<Users className="h-10 w-10" />}
            />
          ) : (
            <>
              <div className="space-y-2 md:hidden">
                {enrollments.map((e) => (
                  <div
                    key={e.enrollmentId}
                    className="rounded-xl border border-border bg-background p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-3">
                        {e.user.profileImage && (
                          <SecureImage
                            src={e.user.profileImage}
                            alt=""
                            className="size-9 shrink-0 rounded-full object-cover"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {[e.user.firstName, e.user.lastName]
                              .filter(Boolean)
                              .join(" ") || e.user.email}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {e.user.email}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Enrolled {formatDate(e.createdAt)}
                          </p>
                        </div>
                      </div>
                      {isAdmin && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 shrink-0 text-destructive"
                          onClick={() => setConfirmEnrollmentRemove(e)}
                        >
                          Revoke
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden min-w-0 overflow-hidden rounded-xl border border-border md:block">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Student</TableHead>
                        <TableHead className="hidden text-xs md:table-cell">Email</TableHead>
                        <TableHead className="hidden text-xs lg:table-cell">Enrolled</TableHead>
                        <TableHead className="hidden text-xs lg:table-cell">Access ends</TableHead>
                        <TableHead className="text-right text-xs">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enrollments.map((e) => (
                        <TableRow key={e.enrollmentId}>
                          <TableCell>
                            <div className="flex min-w-0 items-center gap-3 font-medium">
                              {e.user.profileImage && (
                                <SecureImage
                                  src={e.user.profileImage}
                                  alt=""
                                  className="size-9 shrink-0 rounded-full object-cover"
                                />
                              )}
                              <span className="truncate">
                                {[e.user.firstName, e.user.lastName]
                                  .filter(Boolean)
                                  .join(" ") || e.user.email}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">
                            {e.user.email}
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground lg:table-cell">
                            {formatDate(e.createdAt)}
                          </TableCell>
                          <TableCell className="hidden text-muted-foreground lg:table-cell">
                            {e.accessEndsAt ? formatDate(e.accessEndsAt) : "—"}
                          </TableCell>
                          <TableCell className="text-right">
                            {isAdmin && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-9 text-destructive"
                                onClick={() => setConfirmEnrollmentRemove(e)}
                              >
                                Revoke
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* ─── Analytics tab ──────────────────────────────────────────── */}
        <TabsContent value="analytics" className="mt-0 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Enrolled" value={analytics?.enrollmentCount ?? "—"} />
            <StatCard
              label="Avg attendance"
              value={
                analytics?.avgAttendancePercent != null
                  ? `${analytics.avgAttendancePercent}%`
                  : "—"
              }
            />
            <StatCard
              label="Avg quiz score"
              value={
                analytics?.avgQuizScorePercent != null
                  ? `${analytics.avgQuizScorePercent}%`
                  : "—"
              }
            />
            <StatCard label="Open doubts" value={analytics?.openDoubts ?? "—"} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Live sessions" value={analytics?.liveSessions ?? 0} />
            <StatCard label="Recordings" value={analytics?.recordings ?? 0} />
            <StatCard label="Resources" value={analytics?.resources ?? 0} />
            <StatCard label="Quizzes" value={analytics?.quizzes ?? 0} />
          </div>
        </TabsContent>

        {/* ─── Resources tab ──────────────────────────────────────────── */}
        <TabsContent value="resources" className="mt-0 space-y-4">
          {resources.length === 0 ? (
            <div className="space-y-3">
              <SectionHeader
                title="Resources"
                description="Upload PDFs for DPP, notes, and references."
                action={
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-9 shrink-0"
                        aria-label="Add resource"
                        title="Add resource"
                      >
                        <Plus />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingResource(null);
                          setResourceDefaultType("DPP");
                          setResourceFormOpen(true);
                        }}
                      >
                        Daily practice (DPP)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingResource(null);
                          setResourceDefaultType("NOTES");
                          setResourceFormOpen(true);
                        }}
                      >
                        Notes
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setEditingResource(null);
                          setResourceDefaultType("REFERENCE");
                          setResourceFormOpen(true);
                        }}
                      >
                        Reference
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
              <EmptyState
                title="No resources yet"
                description="Upload PDFs for DPP, notes, and references."
                icon={<FileText className="h-10 w-10" />}
              />
            </div>
          ) : (
            (["DPP", "NOTES", "REFERENCE"] as const).map((type) => {
              const list = resources.filter((r) => r.type === type);
              const title =
                type === "DPP"
                  ? "Daily practice"
                  : type === "NOTES"
                    ? "Notes"
                    : "Reference";
              return (
                <section key={type}>
                  <SectionHeader
                    title={title}
                    description={
                      type === "DPP"
                        ? "Daily practice problem PDFs."
                        : type === "NOTES"
                          ? "Study material and notes."
                          : "Reference reading."
                    }
                    action={
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-9 shrink-0"
                        aria-label={`Add ${title.toLowerCase()}`}
                        title={`Add ${title.toLowerCase()}`}
                        onClick={() => {
                          setEditingResource(null);
                          setResourceDefaultType(type);
                          setResourceFormOpen(true);
                        }}
                      >
                        <Plus />
                      </Button>
                    }
                  />
                  {list.length === 0 ? (
                    <p className="text-sm text-muted-foreground">None yet.</p>
                  ) : (
                    <ul className="space-y-2">
                      {list.map((r) => (
                        <li
                          key={r.resourceId}
                          className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-medium line-clamp-1">
                              {r.dayNumber ? `Day ${r.dayNumber} — ` : ""}
                              {r.title}
                            </p>
                            {r.description && (
                              <p className="text-xs text-muted-foreground line-clamp-1">
                                {r.description}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                            <Button asChild size="icon" variant="ghost" className="size-9">
                              <a href={r.fileUrl} target="_blank" rel="noreferrer">
                                <ExternalLink className="size-4" />
                              </a>
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-9"
                              onClick={() => {
                                setEditingResource(r);
                                setResourceFormOpen(true);
                              }}
                            >
                              <Pencil className="size-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-9 text-destructive"
                              onClick={() => setConfirmResourceDelete(r)}
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })
          )}
        </TabsContent>

        {/* ─── Quizzes tab ────────────────────────────────────────────── */}
        <TabsContent value="quizzes" className="mt-0 space-y-3">
          <SectionHeader
            title="Quizzes"
            description="Tests and assessments for enrolled students."
            action={
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 shrink-0"
                aria-label="New quiz"
                title="New quiz"
                onClick={() => {
                  setEditingQuiz(null);
                  setQuizFormOpen(true);
                }}
              >
                <Plus />
              </Button>
            }
          />
          {quizzes.length === 0 ? (
            <EmptyState
              title="No quizzes yet"
              description="Create your first quiz or test for students."
              icon={<ClipboardList className="h-10 w-10" />}
            />
          ) : (
            <>
              <div className="space-y-2 md:hidden">
                {quizzes.map((q) => (
                  <div
                    key={q.quizId}
                    className="rounded-xl border border-border bg-background p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link
                          href={`/admin/batches/${batchId}/quizzes/${q.quizId}`}
                          className="font-medium hover:underline"
                        >
                          {q.title}
                        </Link>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {q.durationMinutes} min · Max {q.maxAttempts} attempts
                        </p>
                        <Badge
                          className="mt-2"
                          variant={q.publishedAt ? "default" : "outline"}
                        >
                          {q.publishedAt ? "Published" : "Draft"}
                        </Badge>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-9 shrink-0">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/admin/batches/${batchId}/quizzes/${q.quizId}`}>
                              <FileQuestion className="size-3.5 mr-2" />
                              Manage questions
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditingQuiz(q);
                              setQuizFormOpen(true);
                            }}
                          >
                            <Pencil className="size-3.5 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive"
                            onClick={() => setConfirmQuizDelete(q)}
                          >
                            <Trash2 className="size-3.5 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                ))}
              </div>
              <div className="hidden min-w-0 overflow-hidden rounded-xl border border-border md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Title</TableHead>
                      <TableHead className="hidden text-xs md:table-cell">Duration</TableHead>
                      <TableHead className="hidden text-xs lg:table-cell">Attempts</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-right text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {quizzes.map((q) => (
                      <TableRow key={q.quizId}>
                        <TableCell>
                          <Link
                            href={`/admin/batches/${batchId}/quizzes/${q.quizId}`}
                            className="font-medium hover:underline"
                          >
                            {q.title}
                          </Link>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">
                          {q.durationMinutes} min
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground lg:table-cell">
                          Max {q.maxAttempts}
                        </TableCell>
                        <TableCell>
                          <Badge variant={q.publishedAt ? "default" : "outline"}>
                            {q.publishedAt ? "Published" : "Draft"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="size-9">
                                <MoreHorizontal className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/admin/batches/${batchId}/quizzes/${q.quizId}`}>
                                  <FileQuestion className="size-3.5 mr-2" />
                                  Manage questions
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => {
                                  setEditingQuiz(q);
                                  setQuizFormOpen(true);
                                }}
                              >
                                <Pencil className="size-3.5 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                className="text-destructive"
                                onClick={() => setConfirmQuizDelete(q)}
                              >
                                <Trash2 className="size-3.5 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </TabsContent>

        {/* ─── Doubts tab ─────────────────────────────────────────────── */}
        <TabsContent value="doubts" className="mt-0 space-y-3">
          <SectionHeader
            title="Doubts"
            description="Student questions and official answers."
          />
          {doubts.length === 0 ? (
            <EmptyState
              title="No doubts posted yet"
              description="Student doubts will appear here."
              icon={<MessageCircleQuestion className="h-10 w-10" />}
            />
          ) : (
            <ul className="space-y-2">
              {doubts.map((d) => (
                <li
                  key={d.doubtId}
                  className="rounded-xl border border-border bg-background p-3 sm:p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/batches/${batchId}/doubts/${d.doubtId}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {d.title}
                        </Link>
                        <Badge
                          variant={
                            d.status === "OPEN"
                              ? "secondary"
                              : d.status === "ANSWERED"
                                ? "default"
                                : "outline"
                          }
                        >
                          {d.status}
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {d.body}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {[d.author.firstName, d.author.lastName].filter(Boolean).join(" ") ||
                          "Student"}
                        {" · "}
                        {formatDateTime(d.createdAt)}
                        {" · "}
                        {d.replyCount} repl{d.replyCount === 1 ? "y" : "ies"}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0 text-destructive"
                      aria-label="Delete doubt"
                      onClick={() => setConfirmDoubtDelete(d)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>

        {/* ─── Announcements tab ───────────────────────────────────────── */}
        <TabsContent value="announcements" className="mt-0 space-y-3">
          <SectionHeader
            title="Announcements"
            description="Notify enrolled students about updates."
            action={
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 shrink-0"
                aria-label="Post announcement"
                title="Post announcement"
                onClick={() => {
                  setEditingAnnouncement(null);
                  setAnnounceFormOpen(true);
                }}
              >
                <Plus />
              </Button>
            }
          />
          {announcements.length === 0 ? (
            <EmptyState
              title="No announcements"
              description="Post schedule changes and important updates."
              icon={<Megaphone className="h-10 w-10" />}
            />
          ) : (
            <ul className="space-y-2">
              {announcements.map((a) => (
                <li
                  key={a.announcementId}
                  className="rounded-xl border border-border bg-background p-3 sm:p-4"
                >
                  <div className="mb-1 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                      {a.pinned && <Pin className="size-3.5 shrink-0 text-amber-500" />}
                      <h3 className="text-sm font-medium">{a.title}</h3>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-9"
                        aria-label="Edit announcement"
                        onClick={() => {
                          setEditingAnnouncement(a);
                          setAnnounceFormOpen(true);
                        }}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-9 text-destructive"
                        aria-label="Delete announcement"
                        onClick={() => setConfirmAnnouncementDelete(a)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                    {a.body}
                  </p>
                  <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <CalendarDays className="size-3 shrink-0" />
                    {formatDateTime(a.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>

      {/* Dialogs */}
      <SubjectFormDialog
        batchId={batchId}
        open={subjectFormOpen}
        onOpenChange={setSubjectFormOpen}
        subject={editingSubject}
      />
      <SessionFormDialog
        batchId={batchId}
        subjects={subjects}
        open={sessionFormOpen}
        onOpenChange={setSessionFormOpen}
        session={editingSession}
        defaultType={sessionDefaultType}
      />
      <EnrollStudentsDialog
        batchId={batchId}
        open={enrollOpen}
        onOpenChange={setEnrollOpen}
      />
      <AnnouncementFormDialog
        batchId={batchId}
        open={announceFormOpen}
        onOpenChange={setAnnounceFormOpen}
        announcement={editingAnnouncement}
      />
      <ResourceFormDialog
        batchId={batchId}
        subjects={subjects}
        open={resourceFormOpen}
        onOpenChange={setResourceFormOpen}
        resource={editingResource}
        defaultType={resourceDefaultType}
      />
      <QuizFormDialog
        batchId={batchId}
        subjects={subjects}
        open={quizFormOpen}
        onOpenChange={setQuizFormOpen}
        quiz={editingQuiz}
      />

      {/* Confirmations */}
      <ConfirmDialog
        open={!!confirmSubjectDelete}
        onOpenChange={(o) => !o && setConfirmSubjectDelete(null)}
        title="Delete subject"
        description={`Delete "${confirmSubjectDelete?.name}"?`}
        onConfirm={() => {
          if (confirmSubjectDelete) {
            deleteSubject.mutate(confirmSubjectDelete.subjectId, {
              onSuccess: () => toast.success("Subject deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmSessionDelete}
        onOpenChange={(o) => !o && setConfirmSessionDelete(null)}
        title="Delete session"
        description={`Delete "${confirmSessionDelete?.title}"?`}
        onConfirm={() => {
          if (confirmSessionDelete) {
            deleteSession.mutate(confirmSessionDelete.sessionId, {
              onSuccess: () => toast.success("Session deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmEnrollmentRemove}
        onOpenChange={(o) => !o && setConfirmEnrollmentRemove(null)}
        title="Revoke access"
        description={`Revoke access for ${confirmEnrollmentRemove?.user.email}?`}
        onConfirm={() => {
          if (confirmEnrollmentRemove) {
            removeEnrollment.mutate(confirmEnrollmentRemove.userId, {
              onSuccess: () => toast.success("Access revoked"),
            });
          }
        }}
        confirmText="Revoke"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmAnnouncementDelete}
        onOpenChange={(o) => !o && setConfirmAnnouncementDelete(null)}
        title="Delete announcement"
        description={`Delete "${confirmAnnouncementDelete?.title}"?`}
        onConfirm={() => {
          if (confirmAnnouncementDelete) {
            deleteAnnouncement.mutate(confirmAnnouncementDelete.announcementId, {
              onSuccess: () => toast.success("Announcement deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmResourceDelete}
        onOpenChange={(o) => !o && setConfirmResourceDelete(null)}
        title="Delete resource"
        description={`Delete "${confirmResourceDelete?.title}"?`}
        onConfirm={() => {
          if (confirmResourceDelete) {
            deleteResource.mutate(confirmResourceDelete.resourceId, {
              onSuccess: () => toast.success("Resource deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmQuizDelete}
        onOpenChange={(o) => !o && setConfirmQuizDelete(null)}
        title="Delete quiz"
        description={`Delete "${confirmQuizDelete?.title}"? All attempts will be lost.`}
        onConfirm={() => {
          if (confirmQuizDelete) {
            deleteQuiz.mutate(confirmQuizDelete.quizId, {
              onSuccess: () => toast.success("Quiz deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
      <ConfirmDialog
        open={!!confirmDoubtDelete}
        onOpenChange={(o) => !o && setConfirmDoubtDelete(null)}
        title="Delete doubt"
        description={`Delete "${confirmDoubtDelete?.title}"?`}
        onConfirm={() => {
          if (confirmDoubtDelete) {
            deleteDoubt.mutate(confirmDoubtDelete.doubtId, {
              onSuccess: () => toast.success("Doubt deleted"),
            });
          }
        }}
        confirmText="Delete"
        variant="destructive"
      />
    </PageLayout>
  );
}
