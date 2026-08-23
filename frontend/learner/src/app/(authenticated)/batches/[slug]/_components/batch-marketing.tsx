"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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
import type { BatchDetail, BatchSubject } from "@/lib/api/services/batches";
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
  formatDate,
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
              {formatDate(batch.startDate)} – {formatDate(batch.endDate)}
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
          <BatchCurriculum batchId={batch.batchId} subjects={batch.subjects} />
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
