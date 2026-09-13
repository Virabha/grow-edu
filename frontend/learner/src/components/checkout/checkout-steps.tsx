"use client";

import type { ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { BatchDetail, BatchTeacher } from "@/lib/api/services/batches";
import { formatSchedule } from "@/lib/format";
import { cn } from "@/lib/utils";

const MODE: Record<BatchDetail["deliveryMode"], string> = {
  LIVE: "Live classes",
  RECORDED: "Self-paced",
  HYBRID: "Live + recorded",
};

function facultyLine(teachers: BatchTeacher[]) {
  const names = [...teachers]
    .sort((a, b) => Number(b.role === "LEAD") - Number(a.role === "LEAD"))
    .map((t) => [t.firstName, t.lastName].filter(Boolean).join(" ").trim())
    .filter(Boolean);
  if (!names.length) return null;
  return names.slice(0, 3).join(" · ");
}

function StepLabel({
  index,
  title,
  hint,
}: {
  index: string;
  title: string;
  hint?: string;
}) {
  return (
    <span className="flex min-w-0 flex-1 items-baseline gap-3 text-left">
      <span className="font-mono text-[11px] font-medium tabular-nums text-primary">
        {index}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-foreground">{title}</span>
        {hint ? (
          <span className="mt-0.5 block font-mono text-[11px] font-normal text-muted-foreground">
            {hint}
          </span>
        ) : null}
      </span>
    </span>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[5.75rem_minmax(0,1fr)] gap-2 border-b border-border py-1.5 last:border-b-0">
      <dt className="font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="min-w-0 text-sm text-foreground">{value}</dd>
    </div>
  );
}

export function CheckoutOrderFacts({ batch }: { batch: BatchDetail }) {
  const faculty = facultyLine(batch.teachers ?? []);
  const subjects = batch.subjects?.map((s) => s.name).filter(Boolean) ?? [];

  return (
    <dl>
      <Fact label="Batch" value={batch.title} />
      {batch.targetExam ? <Fact label="Exam" value={batch.targetExam} /> : null}
      {faculty ? <Fact label="Faculty" value={faculty} /> : null}
      <Fact label="Schedule" value={formatSchedule(batch.startDate, batch.endDate)} />
      <Fact label="Mode" value={MODE[batch.deliveryMode]} />
      {batch.language ? <Fact label="Language" value={batch.language} /> : null}
      {subjects.length ? (
        <Fact label="Subjects" value={subjects.slice(0, 6).join(" · ")} />
      ) : null}
    </dl>
  );
}

const HOW_TO = [
  "Pay the exact amount via UPI or bank transfer — short or extra rupees delay matching.",
  "Copy the UTR / UPI reference from your app after it succeeds.",
  "Attach a screenshot and submit proof in the section above.",
  "We enroll you as soon as an admin confirms the transfer.",
];

export function CheckoutHowToPay({
  instructions,
}: {
  instructions?: string | null;
}) {
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        {HOW_TO.map((step, i) => (
          <li key={step} className="flex gap-2.5 text-sm leading-snug text-foreground">
            <span className="mt-px w-5 shrink-0 font-mono text-[11px] font-medium text-primary">
              {String(i + 1).padStart(2, "0")}
            </span>
            <span>{step}</span>
          </li>
        ))}
      </ol>
      {instructions ? (
        <p className="border-t border-border pt-2.5 text-xs leading-relaxed text-muted-foreground">
          {instructions}
        </p>
      ) : null}
    </div>
  );
}

export function CheckoutAccordion({
  defaultValue,
  children,
  className,
}: {
  defaultValue?: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <Accordion
      type="multiple"
      defaultValue={defaultValue ?? ["order", "pay", "proof"]}
      className={cn("overflow-hidden rounded-md border border-border bg-card", className)}
    >
      {children}
    </Accordion>
  );
}

export function CheckoutAccordionItem({
  value,
  index,
  title,
  hint,
  children,
}: {
  value: string;
  index: string;
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={value} className="px-3">
      <AccordionTrigger className="hover:no-underline">
        <StepLabel index={index} title={title} hint={hint} />
      </AccordionTrigger>
      <AccordionContent>{children}</AccordionContent>
    </AccordionItem>
  );
}
