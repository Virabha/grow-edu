"use client";

import { use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  MessageCircle,
  Play,
  User,
  Video,
} from "lucide-react";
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

function buildCTA(
  batch: BatchDetail,
  slug: string,
  isLoggedIn: boolean,
): { href: string; label: string } {
  if (batch.isEnrolled) {
    return { href: `/courses/${slug}/learn`, label: "Go to course" };
  }
  if (batch.pendingPaymentId) {
    if (batch.pendingPaymentStatus === "PROOF_UPLOADED") {
      return { href: `/batches/${slug}/checkout`, label: "View payment status" };
    }
    return { href: `/batches/${slug}/checkout`, label: "Complete payment" };
  }
  const checkout = `/batches/${slug}/checkout`;
  const dest = isLoggedIn
    ? checkout
    : `/login?redirect=${encodeURIComponent(checkout)}`;
  if (batch.price === 0) {
    return {
      href: dest,
      label: isLoggedIn ? "Enroll for free" : "Sign in to enroll for free",
    };
  }
  return {
    href: dest,
    label: isLoggedIn
      ? `Enroll — ${batch.currency} ${batch.price.toFixed(0)}`
      : `Sign in to enroll — ${batch.currency} ${batch.price.toFixed(0)}`,
  };
}

export default function CourseDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(props.params);
  const { data: batch, isLoading, error } = useBatchBySlug(slug);
  const { user, isHydrated } = useAuthStore();
  const isLoggedIn = isHydrated && !!user;

  if (isLoading) {
    return <DetailSkeleton />;
  }

  if (!batch || error) {
    return (
      <div className="container mx-auto px-4 py-12 sm:px-6 md:py-14">
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-8 text-center">
          <div className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground/55">
            <BookOpen className="size-5" />
          </div>
          <h1 className="font-display text-base font-medium">Course not found</h1>
          <p className="max-w-sm text-sm text-muted-foreground">
            This course doesn&apos;t exist or may have been removed.
          </p>
          <Button asChild variant="outline" size="sm" className="mt-2 h-8 rounded-full">
            <Link href="/courses">
              <ArrowLeft className="size-3.5" />
              Browse courses
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const cta = buildCTA(batch, slug, isLoggedIn);

  return (
    <div className="min-h-screen pb-20 lg:pb-0">
      <HeroSection batch={batch} slug={slug} isLoggedIn={isLoggedIn} />

      <div className="border-b border-border bg-card lg:hidden">
        <div className="container mx-auto px-4 py-4 sm:px-6">
          <PurchaseCard batch={batch} slug={slug} isLoggedIn={isLoggedIn} />
        </div>
      </div>

      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8 md:py-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <main className="min-w-0 space-y-8">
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
          </main>

          <aside className="hidden lg:block">
            <div className="sticky top-24">
              <PurchaseCard batch={batch} slug={slug} isLoggedIn={isLoggedIn} />
            </div>
          </aside>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/80 bg-card/95 px-4 py-3 backdrop-blur-xl lg:hidden">
        <Button asChild className="h-11 w-full gap-2 font-semibold" size="lg">
          <Link href={cta.href}>{cta.label}</Link>
        </Button>
      </div>
    </div>
  );
}

function HeroSection({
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

  const leadTeachers = batch.teachers.filter(
    (t) => t.role === "LEAD" || t.role === "SUBJECT",
  );

  return (
    <section className="bg-[var(--canvas-deep)] text-[oklch(0.96_0.008_75)]">
      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 md:py-14">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y-4"
          >
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-[11px] text-[oklch(0.72_0.015_70)]">
                <li>
                  <Link
                    href="/"
                    className="hover:text-[oklch(0.96_0.008_75)] transition-colors"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3" />
                </li>
                <li>
                  <Link
                    href="/courses"
                    className="hover:text-[oklch(0.96_0.008_75)] transition-colors"
                  >
                    Courses
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3" />
                </li>
                <li
                  aria-current="page"
                  className="max-w-[200px] truncate text-[oklch(0.96_0.008_75)]"
                >
                  {batch.title}
                </li>
              </ol>
            </nav>

            {batch.targetExam && (
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-background/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-background/80 backdrop-blur-md">
                <span className="inline-block h-px w-6 bg-background/30" />
                {batch.targetExam}
              </div>
            )}

            <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              {batch.title}
            </h1>

            {batch.shortDescription && (
              <p className="max-w-2xl text-sm leading-relaxed text-[oklch(0.8_0.01_70)] sm:text-base">
                {batch.shortDescription}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[oklch(0.72_0.015_70)]">
              <span className="inline-flex items-center gap-1">
                <Globe className="size-3.5" />
                {batch.language}
              </span>
              {batch.subjects.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="size-3.5" />
                    {batch.subjects.length} subject
                    {batch.subjects.length === 1 ? "" : "s"}
                  </span>
                </>
              )}
              {batch.updatedAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Updated {formatDate(batch.updatedAt)}</span>
                </>
              )}
            </div>

            {leadTeachers.length > 0 && (
              <p className="text-xs text-[oklch(0.72_0.015_70)]">
                Taught by{" "}
                {leadTeachers.map((t, i) => (
                  <span key={t.userId}>
                    <span className="font-medium text-[oklch(0.9_0.012_75)]">
                      {teacherDisplayName(t)}
                    </span>
                    {i < leadTeachers.length - 1 && ", "}
                  </span>
                ))}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-1 lg:hidden">
              <div className="flex items-baseline gap-2">
                {batch.price === 0 ? (
                  <span className="font-display text-2xl font-semibold text-emerald-400">
                    Free
                  </span>
                ) : (
                  <>
                    <span className="font-display text-2xl font-semibold">
                      {batch.currency} {batch.price.toFixed(0)}
                    </span>
                    {compareAt && compareAt > batch.price && (
                      <span className="text-sm text-[oklch(0.6_0.01_70)] line-through">
                        {batch.currency} {compareAt.toFixed(0)}
                      </span>
                    )}
                    {discount !== null && discount > 0 && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                        −{discount}%
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="hidden lg:block"
          >
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-2xl">
              {(batch.bannerImage ?? batch.thumbnail) && (
                <div className="aspect-video w-full overflow-hidden bg-muted">
                  <SecureImage
                    src={batch.bannerImage ?? batch.thumbnail ?? ""}
                    alt={batch.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div className="p-5">
                <PurchaseCard
                  batch={batch}
                  slug={slug}
                  isLoggedIn={isLoggedIn}
                />
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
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

  const cta = buildCTA(batch, slug, isLoggedIn);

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
          <span className="font-display text-2xl font-semibold text-emerald-600">
            Free
          </span>
        ) : (
          <>
            <span className="font-display text-2xl font-semibold">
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

      <Button asChild className="h-11 w-full gap-2 font-semibold text-sm" size="lg">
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
      <div className="mt-4 grid gap-2.5 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
        {useOutcomes
          ? outcomes.map((outcome, i) => (
              <div key={i} className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span className="text-sm leading-snug text-foreground/85">
                  {outcome}
                </span>
              </div>
            ))
          : subjects.map((s) => (
              <div key={s.subjectId} className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[10px] font-bold text-primary"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <span className="text-sm leading-snug text-foreground/85">
                  {s.name}
                </span>
              </div>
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
    <div>
      <div className="bg-[var(--canvas-deep)] py-12 md:py-14">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <Skeleton className="h-3 w-40 bg-white/10" />
              <Skeleton className="h-8 w-4/5 bg-white/10" />
              <Skeleton className="h-4 w-2/3 bg-white/10" />
              <Skeleton className="h-4 w-1/2 bg-white/10" />
            </div>
            <div className="hidden lg:block">
              <Skeleton className="aspect-video w-full rounded-2xl bg-white/10" />
            </div>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-8 md:py-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-8">
            <Skeleton className="h-40 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-56 w-full rounded-2xl" />
          </div>
          <div className="hidden lg:block">
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
