"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  MessageCircle,
  Play,
  User,
  Video,
} from "lucide-react";
import { BackLink } from "@/components/layout/back-link";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SecureImage } from "@/components/ui/secure-image";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  useBatchBySlug,
  useBatchCurriculum,
} from "@/lib/hooks/use-batches";
import { useAuthStore } from "@/lib/store/auth-store";
import { buildPurchaseCta } from "@/lib/purchase-cta";
import { cn } from "@/lib/utils";
import { RichDocumentView } from "@/components/rich-document-view";
import {
  isEmptyRichDocument,
  type RichDocument,
} from "@/lib/rich-document";
import type {
  BatchDetail,
  BatchSubject,
  BatchTeacher,
  CourseFaqEntry,
  CurriculumSubject,
} from "@/lib/api/services/batches";

const DESCRIPTION_CLAMP_PX = 320;

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
}

function teacherDisplayName(t: BatchTeacher): string {
  const parts = [t.firstName, t.lastName].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : t.email;
}

function teacherInitials(t: BatchTeacher): string {
  const first = t.firstName?.charAt(0) ?? "";
  const last = t.lastName?.charAt(0) ?? "";
  return (first + last).toUpperCase() || "?";
}

function coursePurchaseCta(
  batch: BatchDetail,
  slug: string,
  isLoggedIn: boolean,
) {
  return buildPurchaseCta({
    slug,
    price: batch.price,
    currency: batch.currency,
    isLoggedIn,
    isEnrolled: batch.isEnrolled,
    pendingPaymentId: batch.pendingPaymentId,
    pendingPaymentStatus: batch.pendingPaymentStatus,
    enrolledHref: `/courses/${slug}/learn`,
    enrolledLabel: "Go to course",
  });
}

export default function CourseDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(props.params);
  const { data: batch, isLoading, error } = useBatchBySlug(slug);
  const { user } = useAuthStore();
  const isLoggedIn = !!user;

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (!batch || error) {
    return (
      <div className="container mx-auto px-4 py-12 sm:px-6 md:py-14">
        <EmptyState
          title="Course not found"
          description="This course doesn't exist or may have been removed."
          icon={<BookOpen />}
          action={<BackLink href="/courses">Browse courses</BackLink>}
        />
      </div>
    );
  }

  const cta = coursePurchaseCta(batch, slug, isLoggedIn);

  return (
    <div className="min-h-screen pb-40 lg:pb-0">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <CourseHeader batch={batch} />
        <div className="grid gap-6 py-5 lg:grid-cols-[minmax(0,1fr)_19.5rem] lg:items-start">
          <aside className="lg:col-start-2 lg:row-start-1 lg:sticky lg:top-24">
            <div className="rounded-lg border border-border bg-card p-4">
              <PurchaseCard batch={batch} slug={slug} isLoggedIn={isLoggedIn} />
            </div>
          </aside>
          <div className="min-w-0 space-y-8 lg:col-start-1 lg:row-start-1">
            <WhatYoullLearnSection
              subjects={batch.subjects}
              outcomes={batch.outcomes ?? []}
            />
            <DescriptionSection
              description={batch.description}
              descriptionRich={batch.descriptionRich}
            />
            <RequirementsSection requirements={batch.requirements ?? []} />
            <TargetAudienceSection targetAudience={batch.targetAudience ?? []} />
            <CurriculumSection
              batchId={batch.batchId}
              subjects={batch.subjects}
            />
            <SkillsSection skills={batch.skills ?? []} />
            <FaqSection faq={batch.faq ?? []} />
            <InstructorsSection teachers={batch.teachers} />
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(4.5rem+max(0.75rem,env(safe-area-inset-bottom)))] z-20 border-t border-border bg-card px-4 py-3 lg:hidden">
        <Button
          asChild
          className="h-11 w-full gap-2 bg-signal font-semibold text-signal-foreground hover:bg-signal/90"
          size="lg"
        >
          <Link href={cta.href}>{cta.label}</Link>
        </Button>
      </div>
    </div>
  );
}

function CourseHeader({ batch }: { batch: BatchDetail }) {
  const leadTeachers = batch.teachers.filter(
    (t) => t.role === "LEAD" || t.role === "SUBJECT",
  );

  return (
    <header className="relative overflow-hidden border-b border-border py-8 md:py-10">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_88%_12%,rgba(29,78,216,0.16),transparent_34%),radial-gradient(circle_at_8%_92%,rgba(168,85,247,0.12),transparent_32%)]"
      />
      <div className="relative z-[1] flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
        {batch.thumbnail ? (
          <SecureImage
            src={batch.thumbnail}
            alt=""
            className="aspect-video w-full max-w-sm overflow-hidden rounded-lg border border-border object-cover lg:w-72 lg:shrink-0"
          />
        ) : null}
        <div className="min-w-0 flex-1">
          <nav aria-label="Breadcrumb" className="font-mono text-[11px] text-muted-foreground">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className="hover:text-foreground">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/courses" className="hover:text-foreground">
                  Courses
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li className="max-w-[20rem] truncate text-foreground">{batch.title}</li>
            </ol>
          </nav>
          {batch.targetExam ? (
            <p className="mt-4 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
              {batch.targetExam}
            </p>
          ) : null}
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl sm:leading-tight">
            {batch.title}
          </h1>
          {batch.shortDescription ? (
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              {batch.shortDescription}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] text-muted-foreground">
            <span className="rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
              {batch.language}
            </span>
            {batch.subjects.length > 0 ? (
              <span className="rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
                {batch.subjects.length} subject{batch.subjects.length === 1 ? "" : "s"}
              </span>
            ) : null}
            {batch.updatedAt ? (
              <span className="rounded-md border border-border bg-card px-2.5 py-1 uppercase tracking-wide text-foreground">
                Updated {formatDate(batch.updatedAt)}
              </span>
            ) : null}
          </div>
          {leadTeachers.length > 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Taught by {leadTeachers.map((t) => teacherDisplayName(t)).join(", ")}
            </p>
          ) : null}
        </div>
      </div>
    </header>
  );
}

function PurchaseCard({
  batch,
  slug,
  isLoggedIn,
}: {
  batch: BatchDetail;
  slug: string;
  isLoggedIn: boolean;
}) {
  const compareAt = batch.compareAtPrice;
  const discount =
    compareAt && compareAt > batch.price
      ? Math.round(((compareAt - batch.price) / compareAt) * 100)
      : null;

  const cta = coursePurchaseCta(batch, slug, isLoggedIn);

  return (
    <div className="space-y-4">
      {batch.pendingPaymentId && !batch.isEnrolled && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "Your payment is under review"
              : "Your payment is not complete yet"}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {batch.pendingPaymentStatus === "PROOF_UPLOADED"
              ? "We will enrol you as soon as an admin approves it."
              : "Finish the payment process to access the course."}
          </p>
        </div>
      )}

      <div className="flex items-baseline gap-3">
        {batch.price === 0 ? (
          <span className="font-mono text-2xl font-semibold text-signal">
            Free
          </span>
        ) : (
          <>
            <span className="font-mono text-2xl font-semibold">
              {batch.currency} {batch.price.toFixed(0)}
            </span>
            {compareAt && compareAt > batch.price && (
              <span className="text-sm text-muted-foreground line-through">
                {batch.currency} {compareAt.toFixed(0)}
              </span>
            )}
            {discount !== null && discount > 0 && (
              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                −{discount}%
              </span>
            )}
          </>
        )}
      </div>

      <Button
        asChild
        className="h-11 w-full gap-2 bg-signal text-sm font-semibold text-signal-foreground hover:bg-signal/90"
        size="lg"
      >
        <Link href={cta.href}>{cta.label}</Link>
      </Button>

      <dl className="divide-y divide-border/50 border-t border-border/60 pt-0 text-xs">
        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <Globe className="size-3.5 shrink-0" />
            Language
          </dt>
          <dd className="font-medium text-foreground">{batch.language}</dd>
        </div>
        <div className="flex items-center justify-between gap-2 py-2">
          <dt className="flex items-center gap-1.5 text-muted-foreground">
            <BookOpen className="size-3.5 shrink-0" />
            Access
          </dt>
          <dd className="font-medium text-foreground">Lifetime</dd>
        </div>
        {batch.subjects.length > 0 && (
          <div className="flex items-center justify-between gap-2 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <GraduationCap className="size-3.5 shrink-0" />
              Subjects
            </dt>
            <dd className="font-medium text-foreground">
              {batch.subjects.length}
            </dd>
          </div>
        )}
        {batch.capacity && (
          <div className="flex items-center justify-between gap-2 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <User className="size-3.5 shrink-0" />
              Seats
            </dt>
            <dd className="font-medium text-foreground">{batch.capacity}</dd>
          </div>
        )}
      </dl>
    </div>
  );
}

function WhatYoullLearnSection({
  subjects,
  outcomes,
}: {
  subjects: BatchSubject[];
  outcomes: string[];
}) {
  const useOutcomes = outcomes.length > 0;
  const hasItems = useOutcomes || subjects.length > 0;

  if (!hasItems) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        What you&apos;ll learn
      </h2>
      <div className="mt-4 divide-y divide-border border-y border-border">
        {useOutcomes
          ? outcomes.map((outcome, i) => (
              <p key={i} className="py-2.5 text-sm text-foreground">
                {outcome}
              </p>
            ))
          : subjects.map((s) => (
              <p key={s.subjectId} className="py-2.5 text-sm text-foreground">
                {s.name}
              </p>
            ))}
      </div>
    </section>
  );
}

function DescriptionSection({
  description,
  descriptionRich,
}: {
  description: string | null;
  descriptionRich?: RichDocument | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const hasRich = !isEmptyRichDocument(descriptionRich);

  useEffect(() => {
    if (!hasRich) return;
    const el = contentRef.current;
    if (!el) return;

    const check = () => setOverflows(el.scrollHeight > DESCRIPTION_CLAMP_PX);
    check();

    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasRich]);

  if (!hasRich && !description) return null;

  const isTextLong = !hasRich && (description?.length ?? 0) > 500;
  const visibleText =
    isTextLong && !expanded ? (description ?? "").slice(0, 500) + "…" : description;
  const showToggle = hasRich ? overflows : isTextLong;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        About this course
      </h2>
      <div className="mt-4">
        {hasRich ? (
          <div
            ref={contentRef}
            className={cn(
              "text-sm text-foreground/80",
              overflows && !expanded && "relative max-h-80 overflow-hidden",
            )}
          >
            <RichDocumentView value={descriptionRich} />
            {overflows && !expanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-background to-transparent" />
            )}
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
            {visibleText}
          </p>
        )}
        {showToggle && (
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            aria-expanded={expanded}
            className="mt-2 text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {expanded ? "Show less" : "Show more"}
          </button>
        )}
      </div>
    </section>
  );
}

function RequirementsSection({ requirements }: { requirements: string[] }) {
  const items = requirements ?? [];
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        Requirements
      </h2>
      <ul className="mt-4 space-y-2">
        {items.map((req, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-foreground/80">
            <span
              className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40"
              aria-hidden="true"
            />
            {req}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TargetAudienceSection({ targetAudience }: { targetAudience: string[] }) {
  const items = targetAudience ?? [];
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        Who this course is for
      </h2>
      <ul className="mt-4 space-y-2">
        {items.map((audience, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-foreground/80">
            <span
              className="mt-2 size-1.5 shrink-0 rounded-full bg-foreground/40"
              aria-hidden="true"
            />
            {audience}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SkillsSection({ skills }: { skills: string[] }) {
  const items = skills ?? [];
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        Skills you&apos;ll gain
      </h2>
      <div className="mt-4 flex flex-wrap gap-2">
        {items.map((skill, i) => (
          <Badge key={i} variant="secondary" className="text-sm font-medium">
            {skill}
          </Badge>
        ))}
      </div>
    </section>
  );
}

function FaqItem({ entry }: { entry: CourseFaqEntry }) {
  const [open, setOpen] = useState(false);

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={cn(
          "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          open && "bg-muted/30",
        )}
      >
        <span className="font-display text-sm font-semibold text-foreground">
          {entry.question}
        </span>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground/60 transition-transform duration-200",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="px-4 pb-4 pt-1 text-sm text-foreground/80">
          {entry.answer}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function FaqSection({ faq }: { faq: CourseFaqEntry[] }) {
  const items = faq ?? [];
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        Frequently asked questions
      </h2>
      <div className="mt-4 overflow-hidden rounded-2xl border border-border">
        {items.map((entry, i) => (
          <div key={i} className={cn(i > 0 && "border-t border-border")}>
            <FaqItem entry={entry} />
          </div>
        ))}
      </div>
    </section>
  );
}

function LessonTypeIcon({ type }: { type: string }) {
  if (type === "VIDEO" || type === "AUDIO" || type.startsWith("LIVE")) {
    return <Video className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />;
  }
  if (type === "DOCUMENT" || type === "TEXT") {
    return <FileText className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />;
  }
  return <MessageCircle className="size-3.5 shrink-0 text-muted-foreground/60" aria-hidden="true" />;
}

function CurriculumSubjectItem({
  subject,
  defaultOpen,
}: {
  subject: CurriculumSubject;
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  const lessons = subject.lessons;
  const lessonCount = lessons.length;
  const totalDuration = lessons.reduce(
    (acc, lesson) => acc + (lesson.duration ?? 0),
    0,
  );

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className={cn(
          "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          open && "bg-muted/30",
        )}
        aria-label={`${open ? "Collapse" : "Expand"} ${subject.name}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="font-display text-sm font-semibold text-foreground">
            {subject.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span className="text-[11px] text-muted-foreground">
            {lessonCount} lesson
            {lessonCount === 1 ? "" : "s"}
            {totalDuration > 0 && ` · ${formatDuration(totalDuration)}`}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground/60 transition-transform duration-200",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </div>
      </CollapsibleTrigger>

      <CollapsibleContent>
        <ul className="divide-y divide-border/50">
          {lessons.map((lesson) => (
            <li
              key={lesson.lessonId}
              className="flex items-center gap-3 px-4 py-2.5"
            >
              {lesson.isFreePreview ? (
                <Play className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              ) : (
                <LessonTypeIcon type={lesson.type} />
              )}
              <span className="min-w-0 flex-1 truncate text-xs text-foreground/80">
                {lesson.title}
              </span>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                {lesson.isFreePreview && (
                  <Badge
                    variant="outline"
                    className="h-4 border-primary/40 px-1.5 text-[9px] font-semibold text-primary"
                  >
                    Preview
                  </Badge>
                )}
                {lesson.duration !== null && lesson.duration > 0 && (
                  <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                    <Clock className="size-3 shrink-0" aria-hidden="true" />
                    {formatDuration(lesson.duration)}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
    </Collapsible>
  );
}

function CurriculumSection({
  batchId,
  subjects,
}: {
  batchId: string;
  subjects: BatchSubject[];
}) {
  const { data: curriculum, isLoading } = useBatchCurriculum(batchId);

  const hasCurriculum = Array.isArray(curriculum) && curriculum.length > 0;
  const hasSubjects = subjects.length > 0;

  if (!hasCurriculum && !hasSubjects && !isLoading) return null;

  const totalLessons = hasCurriculum
    ? curriculum.reduce((a, s) => a + s.lessons.length, 0)
    : 0;

  const totalDuration = hasCurriculum
    ? curriculum.reduce(
        (a, s) => a + s.lessons.reduce((la, l) => la + (l.duration ?? 0), 0),
        0,
      )
    : 0;

  return (
    <section>
      <div className="flex flex-wrap items-baseline gap-3">
        <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
          Course curriculum
        </h2>
        {hasCurriculum && (
          <span className="text-xs text-muted-foreground">
            {totalLessons} lesson{totalLessons === 1 ? "" : "s"}
            {totalDuration > 0 && ` · ${formatDuration(totalDuration)} total`}
          </span>
        )}
      </div>

      {isLoading ? (
        <div className="mt-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-xl" />
          ))}
        </div>
      ) : hasCurriculum ? (
        <div className="mt-4 overflow-hidden rounded-2xl border border-border">
          {curriculum.map((subject, idx) => (
            <div
              key={subject.subjectId}
              className={cn(idx > 0 && "border-t border-border")}
            >
              <CurriculumSubjectItem
                subject={subject}
                defaultOpen={idx === 0}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-2xl border border-border">
          <ul className="divide-y divide-border/50">
            {subjects.map((s) => (
              <li
                key={s.subjectId}
                className="flex items-center gap-3 px-4 py-3.5"
              >
                {s.color && (
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: s.color }}
                    aria-hidden="true"
                  />
                )}
                <BookOpen
                  className="size-4 shrink-0 text-muted-foreground/50"
                  aria-hidden="true"
                />
                <span className="text-sm font-medium text-foreground/85">
                  {s.name}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function InstructorsSection({ teachers }: { teachers: BatchTeacher[] }) {
  if (teachers.length === 0) return null;

  const mainTeachers = teachers.filter(
    (t) => t.role === "LEAD" || t.role === "SUBJECT",
  );
  const displayTeachers = mainTeachers.length > 0 ? mainTeachers : teachers;

  return (
    <section>
      <h2 className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
        {displayTeachers.length === 1 ? "Your instructor" : "Your instructors"}
      </h2>
      <div className="mt-4 space-y-4">
        {displayTeachers.map((t) => (
          <article
            key={t.userId}
            className="flex items-start gap-4 rounded-xl border border-border/70 bg-card p-4"
          >
            <div className="size-14 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-border">
              {t.profileImage ? (
                <SecureImage
                  src={t.profileImage}
                  alt={teacherDisplayName(t)}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-primary/10">
                  <span className="font-display text-base font-semibold text-primary">
                    {teacherInitials(t)}
                  </span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-base font-semibold leading-tight text-foreground">
                {teacherDisplayName(t)}
              </p>
              <Badge
                variant="outline"
                className="mt-1.5 text-[10px] font-medium"
              >
                {t.role === "LEAD"
                  ? "Lead Instructor"
                  : t.role === "SUBJECT"
                    ? "Subject Expert"
                    : "Teaching Assistant"}
              </Badge>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="container mx-auto px-4 py-4 sm:px-6 lg:px-8">
      <Skeleton className="h-3 w-40" />
      <Skeleton className="mt-3 h-8 w-2/3" />
      <Skeleton className="mt-2 h-4 w-1/2" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-56 w-full rounded-lg" />
      </div>
    </div>
  );
}
