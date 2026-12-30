"use client";

import { useState } from "react";
import { Award, Check, ChevronDown } from "lucide-react";
import { SecureImage } from "@/components/ui/secure-image";
import {
  catalogChipClass,
  catalogEyebrowClass,
  letterTileClass,
} from "@/components/catalog/catalog-ui";
import type { BatchDetail, BatchSubject, CourseFaqEntry } from "@/lib/api/services/batches";
import { cn } from "@/lib/utils";
import { BatchCurriculum } from "./batch-curriculum";
import {
  batchInclusions,
  deliveryModeLabel,
  formatSchedule,
  leadTeachers,
  teacherDisplayName,
  teacherInitials,
  teacherRoleLabel,
} from "../lib/batch-helpers";

export function BatchMarketingBody({ batch }: { batch: BatchDetail }) {
  const teachers = leadTeachers(batch.teachers);

  return (
    <div className="space-y-7">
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
    <section>
      <p className={catalogEyebrowClass}>Included</p>
      <h2 className="h-display mt-1 text-2xl md:text-3xl">What you get</h2>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3 text-base text-foreground">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-(--h-blue) text-white">
              <Check className="size-3.5" strokeWidth={3} aria-hidden />
            </span>
            {item}
          </li>
        ))}
      </ul>
      {subjects.length > 0 ? (
        <div className="mt-4">
          <p className={catalogEyebrowClass}>Subjects</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {subjects.map((s) => (
              <span key={s.subjectId} className={catalogChipClass}>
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">This cohort</h2>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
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
    <section className="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
      <Award className="mt-0.5 size-5 shrink-0 text-signal" />
      <div>
        <h2 className="text-base font-semibold tracking-tight">Certificate of completion</h2>
        <p className="mt-1 text-sm text-muted-foreground">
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">What you will learn</h2>
      <ul className="mt-3 divide-y divide-border border-y border-border">
        {outcomes.map((item, i) => (
          <li key={i} className="py-2.5 text-sm text-foreground">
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">What you need</h2>
      <ul className="mt-3 space-y-2">
        {requirements.map((item, i) => (
          <li key={i} className="text-sm text-muted-foreground">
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">This course is for you if</h2>
      <ul className="mt-3 space-y-2">
        {targetAudience.map((item, i) => (
          <li key={i} className="text-sm text-muted-foreground">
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">Frequently asked questions</h2>
      <div className="mt-3 divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
        {faq.map((entry, i) => (
          <div key={i}>
            <button
              type="button"
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40"
              aria-expanded={open === i}
            >
              <span className={cn("text-sm font-medium", open === i && "text-primary")}>
                {entry.question}
              </span>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-150",
                  open === i && "rotate-180",
                )}
              />
            </button>
            {open === i ? (
              <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">
                {entry.answer}
              </p>
            ) : null}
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
      <h2 className="h-display mt-1 text-2xl md:text-3xl">
        {teachers.length === 1 ? "Your instructor" : "Your instructors"}
      </h2>
      <div className="mt-3 grid gap-2 min-[900px]:grid-cols-2">
        {teachers.map((t) => (
          <article
            key={t.userId}
            className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
          >
            {t.profileImage ? (
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                <SecureImage
                  src={t.profileImage}
                  alt={teacherDisplayName(t)}
                  className="size-full object-cover"
                />
              </div>
            ) : (
              <span className={letterTileClass}>{teacherInitials(t)}</span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{teacherDisplayName(t)}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {teacherRoleLabel(t.role)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function batchStatusChips(batch: BatchDetail) {
  return [
    batch.status.charAt(0) + batch.status.slice(1).toLowerCase(),
    deliveryModeLabel(batch.deliveryMode),
    formatSchedule(batch.startDate, batch.endDate),
  ];
}

export function batchTaughtBy(batch: BatchDetail) {
  const teachers = leadTeachers(batch.teachers);
  if (teachers.length === 0) return null;
  return `Taught by ${teachers.map(teacherDisplayName).join(", ")}.`;
}
