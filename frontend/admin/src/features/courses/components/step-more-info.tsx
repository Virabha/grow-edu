"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { AlertCircle, Plus, Trash2 } from "lucide-react";
import type { Batch, CourseFaqEntry } from "@/features/batches/types";
import { uploadFile } from "@/lib/api/upload";
import { richDocumentToPlainText } from "@/lib/rich-document";
import { RichEditor } from "./rich-editor/rich-editor";
import { AutosavedField } from "./autosaved-field";
import { OrderedListEditor } from "./ordered-list-editor";
import { SkillsField } from "./skills-field";
import type { CourseStepProps } from "./step-props";

export function StepMoreInfo({
  batch,
  editable,
  autosave,
  applyLocally,
  validity,
  readinessRequirements,
}: CourseStepProps) {
  const commit = useCallback(
    (patch: Record<string, unknown>) => {
      applyLocally(patch as Partial<Batch>);
      autosave.set(patch);
    },
    [applyLocally, autosave],
  );

  const commitNow = useCallback(
    (patch: Record<string, unknown>) => {
      commit(patch);
      autosave.flush();
    },
    [commit, autosave],
  );

  const descriptionError =
    readinessRequirements.find((r) => r.field === "description")?.message ?? null;
  const outcomesError =
    readinessRequirements.find((r) => r.field === "outcomes")?.message ?? null;

  const faqEntries = batch.faq ?? [];

  const editFaq = useCallback(
    (index: number, patch: Partial<CourseFaqEntry>) => {
      const next = (batch.faq ?? []).map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry,
      );
      commit({ faq: next.filter((e) => e.question.trim() && e.answer.trim()) });
      applyLocally({ faq: next });
    },
    [batch.faq, commit, applyLocally],
  );

  return (
    <div className="min-w-0 space-y-6">
      <section className="space-y-3">
        <header className="space-y-0.5">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Description
          </h2>
          <p className="text-xs text-muted-foreground">
            The pitch on the course page.
          </p>
        </header>

        <RichEditor
          value={batch.descriptionRich}
          disabled={!editable}
          placeholder="What the course covers, how it is taught, and what makes it worth the time."
          uploadImage={(file) => uploadFile(file, "misc")}
          onChange={(next) =>
            commit({
              descriptionRich: next,
              description: richDocumentToPlainText(next),
            })
          }
        />
        {descriptionError !== null && (
          <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
            <AlertCircle className="size-3 shrink-0" />
            {descriptionError}
          </p>
        )}
      </section>

      <section className="space-y-5">
        <OrderedListEditor
          label="What learners get"
          hint="Short bullets on the course page. Lead with the strongest outcome."
          placeholder="Build and deploy a full-stack app"
          addLabel="Add an outcome"
          value={batch.outcomes}
          disabled={!editable}
          onChange={(next) => commit({ outcomes: next })}
          onReorder={(next) => commitNow({ outcomes: next })}
        />
        {outcomesError !== null && (
          <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
            <AlertCircle className="size-3 shrink-0" />
            {outcomesError}
          </p>
        )}

        <OrderedListEditor
          label="Requirements"
          hint="What they need before they start."
          placeholder="Basic JavaScript"
          addLabel="Add a requirement"
          value={batch.requirements}
          disabled={!editable}
          onChange={(next) => commit({ requirements: next })}
          onReorder={(next) => commitNow({ requirements: next })}
        />

        <OrderedListEditor
          label="Who this course is for"
          hint="Who should enrol."
          placeholder="Junior developers moving into full-stack work"
          addLabel="Add an audience"
          value={batch.targetAudience}
          disabled={!editable}
          onChange={(next) => commit({ targetAudience: next })}
          onReorder={(next) => commitNow({ targetAudience: next })}
        />

        <SkillsField
          value={batch.skills ?? []}
          disabled={!editable}
          onChange={(next) => commitNow({ skills: next })}
        />
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <AutosavedField
          name="estimatedDurationMinutes"
          label="Duration (minutes)"
          initialValue={String(batch.estimatedDurationMinutes ?? "")}
          hint="Total time to complete."
          parse={(raw) => (raw === "" ? undefined : Number(raw))}
          onCommit={commit}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              type="number"
              min={0}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              className="h-9"
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="targetExam"
          label="Target exam"
          initialValue={batch.targetExam ?? ""}
          hint="Optional."
          onCommit={commit}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              className="h-9"
              placeholder="e.g. NEET 2027"
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>
      </section>

      <section className="space-y-3">
        <header className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-sm font-medium tracking-tight text-foreground">
              FAQ
            </h2>
            <p className="text-xs text-muted-foreground">
              Common questions, answered once.
            </p>
          </div>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-9 shrink-0"
            disabled={!editable}
            aria-label="Add a question"
            title="Add a question"
            onClick={() =>
              applyLocally({
                faq: [...faqEntries, { question: "", answer: "" }],
              })
            }
          >
            <Plus />
          </Button>
        </header>

        <div className="space-y-3">
          {faqEntries.length === 0 && (
            <div className="rounded-lg border border-dashed border-border p-3">
              <p className="text-xs font-medium text-foreground">
                No questions added
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {editable
                  ? "This section is optional. Use the + above to add the questions learners ask before they enrol."
                  : "Nobody has added FAQ entries to this course."}
              </p>
            </div>
          )}
          {faqEntries.map((entry, index) => (
            <div
              key={index}
              className="min-w-0 space-y-2 overflow-hidden rounded-lg border border-border p-3"
            >
              <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">
                  Question {index + 1}
                </Label>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="ml-auto size-9 shrink-0"
                  disabled={!editable}
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() =>
                    commitNow({
                      faq: faqEntries.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
              <Input
                value={entry.question}
                disabled={!editable}
                className="h-9"
                placeholder="Do I need prior experience?"
                onChange={(e) => editFaq(index, { question: e.target.value })}
              />
              <Textarea
                rows={2}
                value={entry.answer}
                disabled={!editable}
                placeholder="No — we start from first principles."
                onChange={(e) => editFaq(index, { answer: e.target.value })}
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
