"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Award, ChevronDown } from "lucide-react";
import { CatalogHero } from "@/components/catalog/catalog-hero";
import { Footer } from "@/components/landing/footer";
import { Button } from "@/components/ui/button";
import { SecureImage } from "@/components/ui/secure-image";
import {
  catalogContainerClass,
  catalogDarkOutlineClass,
  catalogEyebrowClass,
  catalogGlassPillClass,
  catalogSectionClass,
} from "@/components/catalog/catalog-ui";
import type { BatchDetail, BatchSubject, CourseFaqEntry } from "@/lib/api/services/batches";
import { cn } from "@/lib/utils";
import { BatchCurriculum } from "./batch-curriculum";
import {
  BatchEnrollCard,
  batchCheckoutHref,
  batchEnrollLabel,
} from "./batch-enroll-card";
import {
  batchInclusions,
  catalogHeroImage,
  deliveryModeLabel,
  formatSchedule,
  leadTeachers,
  teacherDisplayName,
  teacherInitials,
  teacherRoleLabel,
} from "./batch-helpers";

export function BatchMarketing({ batch, slug }: { batch: BatchDetail; slug: string }) {
  const teachers = leadTeachers(batch.teachers);
  const heroImage = catalogHeroImage(batch.bannerImage || batch.thumbnail);
  const taughtBy =
    teachers.length > 0
      ? `Taught by ${teachers.map(teacherDisplayName).join(", ")}.`
      : null;
  const subtitle = [batch.shortDescription, taughtBy].filter(Boolean).join(" ");

  return (
    <>
      <CatalogHero
        eyebrow={batch.targetExam ?? "Live cohort"}
        title={batch.title}
        subtitle={subtitle || undefined}
        image={heroImage}
        actions={
          <>
            <span className={catalogGlassPillClass}>{batch.status}</span>
            <span className={catalogGlassPillClass}>
              {deliveryModeLabel(batch.deliveryMode)}
            </span>
            <span className={catalogGlassPillClass}>
              {formatSchedule(batch.startDate, batch.endDate)}
            </span>
            <Button asChild size="lg" className="h-10 rounded-full px-5 lg:hidden">
              <Link href={batchCheckoutHref(slug)}>{batchEnrollLabel(batch)}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className={catalogDarkOutlineClass}>
              <Link href="/batches">
                <ArrowLeft className="size-3.5" />
                All batches
              </Link>
            </Button>
          </>
        }
        aside={<BatchEnrollCard batch={batch} slug={slug} tone="dark" />}
      />

      <section className={catalogSectionClass}>
        <div className={cn(catalogContainerClass, "max-w-3xl space-y-8")}>
          <div className="lg:hidden">
            <BatchEnrollCard batch={batch} slug={slug} tone="light" />
          </div>
          <InclusionsSection mode={batch.deliveryMode} subjects={batch.subjects} />
          <AboutSection description={batch.description} />
          <CertificateSection awarded={batch.awardsCertificate} />
          <OutcomesSection outcomes={batch.outcomes} />
          <RequirementsSection requirements={batch.requirements} />
          <TargetAudienceSection targetAudience={batch.targetAudience} />
          <BatchCurriculum batchId={batch.batchId} subjects={batch.subjects} />
          <CourseFaqSection faq={batch.faq} />
          <InstructorsSection teachers={teachers} />
        </div>
      </section>

      <Footer />
    </>
  );
}

function InclusionsSection({
  mode,
  subjects,
}: {
  mode: BatchDetail["deliveryMode"];
  subjects: BatchSubject[];
}) {
  const items = batchInclusions(mode);

  return (
    <section className="space-y-4">
      <header>
        <p className={catalogEyebrowClass}>Included</p>
        <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
          What you get
        </h2>
      </header>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item) => (
          <li
            key={item}
            className="flex items-center gap-3 rounded-xl border border-border/80 bg-card px-4 py-3.5 text-sm text-foreground/85"
          >
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/12 text-[10px] font-bold text-primary">
              ✓
            </span>
            {item}
          </li>
        ))}
      </ul>
      {subjects.length > 0 ? (
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Subjects
          </p>
          <div className="flex flex-wrap gap-2">
            {subjects.map((s) => (
              <span
                key={s.subjectId}
                className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1.5 text-sm"
              >
                {s.color ? (
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                ) : null}
                {s.name}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function AboutSection({ description }: { description: string | null }) {
  const [expanded, setExpanded] = useState(false);
  if (!description) return null;

  const isLong = description.length > 420;
  const visible = isLong && !expanded ? `${description.slice(0, 420)}…` : description;

  return (
    <section>
      <p className={catalogEyebrowClass}>About</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        This cohort
      </h2>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/80">
        {visible}
      </p>
      {isLong ? (
        <button
          type="button"
          onClick={() => setExpanded((p) => !p)}
          className="mt-2 text-xs font-semibold text-primary underline-offset-2 hover:underline"
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </section>
  );
}

function CertificateSection({ awarded }: { awarded: boolean }) {
  if (!awarded) return null;
  return (
    <section className="flex items-start gap-4 rounded-xl border border-primary/20 bg-primary/6 p-4 sm:p-5">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
        <Award className="size-5" />
      </span>
      <div>
        <h2 className="font-display text-base font-medium tracking-tight">
          Certificate of completion
        </h2>
        <p className="mt-1 text-sm text-foreground/75">
          Finish this course to earn a certificate you can share and verify.
        </p>
      </div>
    </section>
  );
}

function OutcomesSection({ outcomes }: { outcomes: string[] }) {
  if (outcomes.length === 0) return null;
  return (
    <section>
      <p className={catalogEyebrowClass}>Outcomes</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        What you will learn
      </h2>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {outcomes.map((item, i) => (
          <li key={i} className="flex items-start gap-3 text-sm text-foreground/85">
            <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-primary/12 text-[10px] font-bold text-primary">
              ✓
            </span>
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function RequirementsSection({ requirements }: { requirements: string[] }) {
  if (requirements.length === 0) return null;
  return (
    <section>
      <p className={catalogEyebrowClass}>Prerequisites</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        What you need
      </h2>
      <ul className="mt-4 space-y-2">
        {requirements.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function TargetAudienceSection({ targetAudience }: { targetAudience: string[] }) {
  if (targetAudience.length === 0) return null;
  return (
    <section>
      <p className={catalogEyebrowClass}>Who this is for</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        This course is for you if
      </h2>
      <ul className="mt-4 space-y-2">
        {targetAudience.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm text-foreground/80">
            <span className="mt-2 size-1.5 shrink-0 rounded-full bg-primary/60" />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

function CourseFaqSection({ faq }: { faq: CourseFaqEntry[] }) {
  const [open, setOpen] = useState<number | null>(null);
  if (faq.length === 0) return null;
  return (
    <section>
      <p className={catalogEyebrowClass}>FAQ</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        Frequently asked questions
      </h2>
      <div className="mt-4 divide-y divide-border/70 overflow-hidden rounded-xl border border-border bg-card">
        {faq.map((entry, i) => (
          <div key={i}>
            <button
              type="button"
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
              aria-expanded={open === i}
            >
              <span
                className={cn(
                  "text-sm font-medium transition-colors",
                  open === i ? "text-primary" : "text-foreground",
                )}
              >
                {entry.question}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform",
                  open === i && "rotate-180",
                )}
              />
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: "easeInOut" }}
                  className="overflow-hidden"
                >
                  <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                    {entry.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

function InstructorsSection({
  teachers,
}: {
  teachers: ReturnType<typeof leadTeachers>;
}) {
  if (teachers.length === 0) return null;

  return (
    <section>
      <p className={catalogEyebrowClass}>Faculty</p>
      <h2 className="font-display mt-1 text-xl font-medium tracking-tight sm:text-2xl">
        {teachers.length === 1 ? "Your instructor" : "Your instructors"}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {teachers.map((t) => (
          <article
            key={t.userId}
            className="flex items-center gap-3 rounded-xl border border-border/80 bg-card p-4"
          >
            <div className="size-14 shrink-0 overflow-hidden rounded-full bg-muted">
              {t.profileImage ? (
                <SecureImage
                  src={t.profileImage}
                  alt={teacherDisplayName(t)}
                  className="size-full object-cover"
                />
              ) : (
                <div className="flex size-full items-center justify-center bg-gradient-to-br from-foreground to-primary/40">
                  <span className="font-display text-base font-medium text-background">
                    {teacherInitials(t)}
                  </span>
                </div>
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display truncate text-base font-medium">{teacherDisplayName(t)}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                {teacherRoleLabel(t.role)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
