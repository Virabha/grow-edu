"use client";

import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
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

  const editFaq = useCallback(
    (index: number, patch: Partial<CourseFaqEntry>) => {
      const next = batch.faq.map((entry, i) =>
        i === index ? { ...entry, ...patch } : entry,
      );
      commit({ faq: next.filter((e) => e.question.trim() && e.answer.trim()) });
      applyLocally({ faq: next });
    },
    [batch.faq, commit, applyLocally],
  );

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <header>
          <h2 className="text-sm font-semibold">Describe the course</h2>
          <p className="text-xs text-muted-foreground">
            The long-form pitch on the course page.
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
      </section>

      <section className="space-y-5">
        <header>
          <h2 className="text-sm font-semibold">What learners get</h2>
          <p className="text-xs text-muted-foreground">
            Concrete beats vague. These appear as bullet lists on the course
            page.
          </p>
        </header>

        <OrderedListEditor
          label="What you'll learn"
          hint="Put the most compelling outcome first."
          placeholder="Build and deploy a full-stack app"
          addLabel="Add an outcome"
          value={batch.outcomes}
          disabled={!editable}
          onChange={(next) => commit({ outcomes: next })}
          onReorder={(next) => commitNow({ outcomes: next })}
        />

        <OrderedListEditor
          label="Requirements"
          hint="What someone needs before starting. Under-prepared learners churn."
          placeholder="Basic JavaScript"
          addLabel="Add a requirement"
          value={batch.requirements}
          disabled={!editable}
          onChange={(next) => commit({ requirements: next })}
          onReorder={(next) => commitNow({ requirements: next })}
        />

        <OrderedListEditor
          label="Who this course is for"
          hint="So the right learners recognise themselves."
          placeholder="Junior developers moving into full-stack work"
          addLabel="Add an audience"
          value={batch.targetAudience}
          disabled={!editable}
          onChange={(next) => commit({ targetAudience: next })}
          onReorder={(next) => commitNow({ targetAudience: next })}
        />

        <SkillsField
          value={batch.skills}
          disabled={!editable}
          onChange={(next) => commitNow({ skills: next })}
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <AutosavedField
          name="estimatedDurationMinutes"
          label="Estimated duration (minutes)"
          initialValue={String(batch.estimatedDurationMinutes ?? "")}
          hint="Total time to complete. Helps learners judge the commitment."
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
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>

        <AutosavedField
          name="targetExam"
          label="Target exam"
          initialValue={batch.targetExam ?? ""}
          hint="Optional. For exam-preparation courses."
          onCommit={commit}
          onValidity={validity.report}
        >
          {({ id, value, invalid, onChange, onBlur }) => (
            <Input
              id={id}
              value={value}
              disabled={!editable}
              aria-invalid={invalid}
              placeholder="e.g. NEET 2027"
              onChange={(e) => onChange(e.target.value)}
              onBlur={onBlur}
            />
          )}
        </AutosavedField>
      </section>

      <section className="space-y-3">
        <header>
          <h2 className="text-sm font-semibold">Frequently asked questions</h2>
          <p className="text-xs text-muted-foreground">
            Answer these once here instead of a hundred times over email.
          </p>
        </header>

        <div className="space-y-3">
          {batch.faq.map((entry, index) => (
            <div
              key={index}
              className="space-y-2 rounded-lg border border-border p-3"
            >
              <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">
                  Question {index + 1}
                </Label>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="ml-auto"
                  disabled={!editable}
                  aria-label={`Remove question ${index + 1}`}
                  onClick={() =>
                    commitNow({
                      faq: batch.faq.filter((_, i) => i !== index),
                    })
                  }
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              </div>
              <Input
                value={entry.question}
                disabled={!editable}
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

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!editable}
          onClick={() =>
            applyLocally({ faq: [...batch.faq, { question: "", answer: "" }] })
          }
        >
          <Plus className="mr-1.5 size-3.5" />
          Add a question
        </Button>
      </section>
    </div>
  );
}
