"use client";

import { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { FormSheet } from "@/components/ui/form-sheet";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import {
  useCreateQuizQuestion,
  useUpdateQuizQuestion,
} from "../hooks/use-batches";
import type { QuizCorrectAnswer, QuizQuestion } from "../types";
import { getApiError } from "@/lib/api/errors";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import {
  EMPTY_RICH_DOCUMENT,
  isEmptyRichDocument,
  richDocumentToPlainText,
  type RichNode,
} from "@/lib/rich-document";
import { uploadFile } from "@/lib/api/upload";

const FIELD_CLS = "h-9 text-sm";
const LABEL_CLS = "text-xs font-medium";

const optionSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1, "Option text required"),
});

const schema = z
  .object({
    order: z.coerce.number().int().min(0).default(0),
    type: z.enum([
      "MCQ_SINGLE",
      "MCQ_MULTI",
      "NUMERICAL",
      "TRUE_FALSE",
      "SHORT_ANSWER",
      "FILL_BLANK",
    ]),
    prompt: z.string().min(1, "Question text required"),
    options: z.array(optionSchema).optional().default([]),
    correctSingle: z.string().optional(),
    correctMulti: z.array(z.string()).optional().default([]),
    numericalValue: z.coerce.number().optional(),
    numericalTolerance: z.coerce.number().min(0).optional(),
    allowPartialCredit: z.boolean().optional().default(false),
    trueFalseAnswer: z.enum(["true", "false"]).optional(),
    acceptedAnswers: z.string().optional(),
    answerPattern: z.string().optional(),
    gaps: z.array(z.object({ accepted: z.string() })).optional().default([]),
    marks: z.coerce.number().min(0).default(1),
    explanation: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "MCQ_SINGLE") {
      if ((v.options?.length ?? 0) < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Need at least 2 options",
        });
      }
      if (!v.correctSingle || !v.options.find((o) => o.id === v.correctSingle)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correctSingle"],
          message: "Pick a correct option",
        });
      }
    } else if (v.type === "MCQ_MULTI") {
      if ((v.options?.length ?? 0) < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["options"],
          message: "Need at least 2 options",
        });
      }
      if (!v.correctMulti || v.correctMulti.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["correctMulti"],
          message: "Pick at least one correct option",
        });
      }
    } else if (v.type === "NUMERICAL") {
      if (v.numericalValue === undefined || Number.isNaN(v.numericalValue)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["numericalValue"],
          message: "Required for numerical",
        });
      }
    } else if (v.type === "TRUE_FALSE") {
      if (v.trueFalseAnswer === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["trueFalseAnswer"],
          message: "Say whether the statement is true or false",
        });
      }
    } else if (v.type === "SHORT_ANSWER") {
      const accepted = splitAccepted(v.acceptedAnswers);
      if (accepted.length === 0 && !v.answerPattern?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["acceptedAnswers"],
          message: "List at least one accepted answer, or give a pattern",
        });
      }
    } else if (v.type === "FILL_BLANK") {
      const filled = (v.gaps ?? []).filter(
        (gap) => splitAccepted(gap.accepted).length > 0,
      );
      if (filled.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["gaps"],
          message: "Add at least one gap with an accepted answer",
        });
      }
    }
  });

function splitAccepted(value: string | undefined): string[] {
  return (value ?? "")
    .split(/[\r\n,]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);
}

type Values = z.infer<typeof schema>;

function makeId() {
  return Math.random().toString(36).slice(2, 8);
}

function defaultValues(order = 0): Values {
  return {
    order,
    type: "MCQ_SINGLE",
    prompt: "",
    options: [
      { id: makeId(), text: "" },
      { id: makeId(), text: "" },
    ],
    correctSingle: undefined,
    correctMulti: [],
    numericalValue: undefined,
    numericalTolerance: 0,
    allowPartialCredit: false,
    trueFalseAnswer: undefined,
    acceptedAnswers: "",
    answerPattern: "",
    gaps: [],
    marks: 1,
    explanation: "",
  };
}

function toRichParagraph(text: string): RichNode[] {
  return [{ type: "p", children: [{ text }] }];
}

export function QuestionFormDialog(props: {
  batchId: string;
  quizId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  question?: QuizQuestion | null;
  nextOrder?: number;
}) {
  const { batchId, quizId, open, onOpenChange, question, nextOrder = 0 } = props;
  const isEditing = !!question;
  const create = useCreateQuizQuestion(batchId, quizId);
  const update = useUpdateQuizQuestion(batchId, quizId);

  const [promptRich, setPromptRich] = useState<RichNode[]>(EMPTY_RICH_DOCUMENT);
  const [explanationRich, setExplanationRich] = useState<RichNode[]>(
    EMPTY_RICH_DOCUMENT,
  );
  const [editorEpoch, setEditorEpoch] = useState(0);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaultValues(nextOrder),
  });
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "options",
    keyName: "key",
  });
  const type = form.watch("type");

  function removeOption(index: number) {
    if (fields.length <= 2) return;
    const removedId = form.getValues(`options.${index}.id`);
    remove(index);
    if (form.getValues("correctSingle") === removedId) {
      form.setValue("correctSingle", undefined);
    }
    form.setValue(
      "correctMulti",
      (form.getValues("correctMulti") ?? []).filter((id) => id !== removedId),
    );
  }

  useEffect(() => {
    if (!open) return;

    const nextPromptRich: RichNode[] = question?.promptRich
      ? question.promptRich
      : question?.prompt
        ? toRichParagraph(question.prompt)
        : [...EMPTY_RICH_DOCUMENT];

    const nextExplanationRich: RichNode[] = question?.explanationRich
      ? question.explanationRich
      : question?.explanation
        ? toRichParagraph(question.explanation)
        : [...EMPTY_RICH_DOCUMENT];

    setPromptRich(nextPromptRich);
    setExplanationRich(nextExplanationRich);
    setEditorEpoch((e) => e + 1);

    if (question) {
      const v: Values = {
        order: question.order,
        type: question.type,
        prompt: question.prompt,
        options: question.options ?? [],
        correctSingle:
          question.type === "MCQ_SINGLE"
            ? (question.correctAnswer as string)
            : undefined,
        correctMulti:
          question.type === "MCQ_MULTI"
            ? ((question.correctAnswer as string[]) ?? [])
            : [],
        numericalValue:
          question.type === "NUMERICAL"
            ? (question.correctAnswer as { value: number }).value
            : undefined,
        numericalTolerance:
          question.type === "NUMERICAL"
            ? (question.correctAnswer as { tolerance?: number }).tolerance ?? 0
            : 0,
        allowPartialCredit: question.allowPartialCredit ?? false,
        trueFalseAnswer:
          question.type === "TRUE_FALSE"
            ? question.correctAnswer === true
              ? "true"
              : "false"
            : undefined,
        acceptedAnswers:
          question.type === "SHORT_ANSWER"
            ? ((question.correctAnswer as { accepted?: string[] }).accepted ?? [])
                .join("\n")
            : "",
        answerPattern:
          question.type === "SHORT_ANSWER"
            ? ((question.correctAnswer as { pattern?: string }).pattern ?? "")
            : "",
        gaps:
          question.type === "FILL_BLANK"
            ? (
                (question.correctAnswer as { gaps?: Array<{ accepted: string[] }> })
                  .gaps ?? []
              ).map((gap) => ({ accepted: gap.accepted.join("\n") }))
            : [],
        marks: Number(question.marks),
        explanation: question.explanation ?? "",
      };
      form.reset(v);
    } else {
      form.reset(defaultValues(nextOrder));
    }
  }, [open, question, nextOrder, form]);

  const isPending = create.isLoading || update.isLoading;

  async function onSubmit(values: Values) {
    try {
      let correctAnswer: QuizCorrectAnswer;
      if (values.type === "MCQ_SINGLE") {
        correctAnswer = values.correctSingle ?? "";
      } else if (values.type === "MCQ_MULTI") {
        correctAnswer = values.correctMulti;
      } else if (values.type === "TRUE_FALSE") {
        correctAnswer = values.trueFalseAnswer === "true";
      } else if (values.type === "SHORT_ANSWER") {
        correctAnswer = {
          accepted: splitAccepted(values.acceptedAnswers),
          ...(values.answerPattern?.trim()
            ? { pattern: values.answerPattern.trim() }
            : {}),
        };
      } else if (values.type === "FILL_BLANK") {
        correctAnswer = {
          gaps: (values.gaps ?? [])
            .map((gap) => ({ accepted: splitAccepted(gap.accepted) }))
            .filter((gap) => gap.accepted.length > 0),
        };
      } else {
        correctAnswer = {
          value: values.numericalValue ?? 0,
          tolerance: values.numericalTolerance ?? 0,
        };
      }

      const payload = {
        order: values.order,
        type: values.type,
        prompt: values.prompt.trim(),
        promptRich: isEmptyRichDocument(promptRich) ? undefined : promptRich,
        options:
          values.type === "MCQ_SINGLE" || values.type === "MCQ_MULTI"
            ? values.options.map((o) => ({ id: o.id, text: o.text }))
            : [],
        correctAnswer,
        allowPartialCredit:
          values.type === "MCQ_MULTI" ? values.allowPartialCredit : false,
        marks: values.marks,
        explanation: values.explanation?.trim() || undefined,
        explanationRich: isEmptyRichDocument(explanationRich)
          ? undefined
          : explanationRich,
      };
      if (isEditing && question) {
        await update.mutateAsync({ questionId: question.questionId, dto: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (err) {
      const apiError = getApiError(err);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit question" : "Add question"}
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isEditing ? "Save" : "Add"}
      submitting={isPending}
      size="lg"
    >
      <Form {...form}>
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem className="col-span-2">
                  <FormLabel className={LABEL_CLS}>Type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className={FIELD_CLS}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="MCQ_SINGLE">MCQ — single</SelectItem>
                      <SelectItem value="MCQ_MULTI">MCQ — multiple</SelectItem>
                      <SelectItem value="TRUE_FALSE">True or false</SelectItem>
                      <SelectItem value="NUMERICAL">Numerical</SelectItem>
                      <SelectItem value="SHORT_ANSWER">Short answer</SelectItem>
                      <SelectItem value="FILL_BLANK">
                        Fill in the blanks
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="marks"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Marks</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={0}
                      step="0.5"
                      {...field}
                      className={FIELD_CLS}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="prompt"
            render={() => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Question</FormLabel>
                <RichEditor
                  key={`prompt-${editorEpoch}`}
                  value={promptRich}
                  placeholder="What is the SI unit of force?"
                  uploadImage={(file) => uploadFile(file, "misc")}
                  onChange={(next) => {
                    setPromptRich(next);
                    form.setValue("prompt", richDocumentToPlainText(next), {
                      shouldValidate: true,
                    });
                  }}
                  maxHeightClassName="max-h-40"
                />
                <FormMessage />
              </FormItem>
            )}
          />

          {type === "MCQ_SINGLE" || type === "MCQ_MULTI" ? (
            <FormField
              control={form.control}
              name="options"
              render={() => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel className={LABEL_CLS}>
                      Options{" "}
                      <span className="font-normal text-muted-foreground">
                        (mark correct
                        {type === "MCQ_MULTI" ? "s" : ""})
                      </span>
                    </FormLabel>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0"
                      aria-label="Add option"
                      title="Add option"
                      onClick={() => append({ id: makeId(), text: "" })}
                    >
                      <Plus />
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    {type === "MCQ_SINGLE" ? (
                      <FormField
                        control={form.control}
                        name="correctSingle"
                        render={({ field: correctField }) => (
                          <>
                            <RadioGroup
                              value={correctField.value ?? ""}
                              onValueChange={correctField.onChange}
                              className="space-y-1.5"
                            >
                              {fields.map((opt, idx) => (
                                <div
                                  key={opt.key}
                                  className="flex items-center gap-2"
                                >
                                  <RadioGroupItem
                                    value={opt.id}
                                    id={`opt-${opt.key}`}
                                    aria-label={`Mark option ${idx + 1} correct`}
                                  />
                                  <Input
                                    className={FIELD_CLS}
                                    placeholder={`Option ${idx + 1}`}
                                    {...form.register(`options.${idx}.text`)}
                                  />
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="size-9 shrink-0 text-destructive"
                                    aria-label={`Remove option ${idx + 1}`}
                                    onClick={() => removeOption(idx)}
                                    disabled={fields.length <= 2}
                                  >
                                    <Trash2 />
                                  </Button>
                                </div>
                              ))}
                            </RadioGroup>
                            <FormMessage />
                          </>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name="correctMulti"
                        render={({ field: correctField }) => (
                          <div className="space-y-1.5">
                            {fields.map((opt, idx) => (
                              <div
                                key={opt.key}
                                className="flex items-center gap-2"
                              >
                                <Checkbox
                                  checked={
                                    correctField.value?.includes(opt.id) ?? false
                                  }
                                  aria-label={`Mark option ${idx + 1} correct`}
                                  onCheckedChange={(checked) => {
                                    const current = correctField.value ?? [];
                                    correctField.onChange(
                                      checked
                                        ? [...current, opt.id]
                                        : current.filter((v) => v !== opt.id),
                                    );
                                  }}
                                />
                                <Input
                                  className={FIELD_CLS}
                                  placeholder={`Option ${idx + 1}`}
                                  {...form.register(`options.${idx}.text`)}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="size-9 shrink-0 text-destructive"
                                  aria-label={`Remove option ${idx + 1}`}
                                  onClick={() => removeOption(idx)}
                                  disabled={fields.length <= 2}
                                >
                                  <Trash2 />
                                </Button>
                              </div>
                            ))}
                            <FormMessage />
                          </div>
                        )}
                      />
                    )}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}

          {type === "MCQ_MULTI" && (
            <FormField
              control={form.control}
              name="allowPartialCredit"
              render={({ field }) => (
                <FormItem className="flex items-start gap-2 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value ?? false}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div>
                    <FormLabel className={LABEL_CLS}>
                      Award partial credit
                    </FormLabel>
                    <p className="text-[11px] text-muted-foreground">
                      Off: only an exactly correct selection scores. On: each
                      correct pick scores, but any wrong pick still scores zero.
                    </p>
                  </div>
                </FormItem>
              )}
            />
          )}

          {type === "TRUE_FALSE" ? (
            <FormField
              control={form.control}
              name="trueFalseAnswer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Correct answer</FormLabel>
                  <FormControl>
                    <RadioGroup
                      value={field.value ?? ""}
                      onValueChange={field.onChange}
                      className="flex gap-4"
                    >
                      <div className="flex items-center gap-1.5">
                        <RadioGroupItem value="true" id="tf-true" />
                        <FormLabel htmlFor="tf-true" className="text-xs font-normal">
                          True
                        </FormLabel>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <RadioGroupItem value="false" id="tf-false" />
                        <FormLabel htmlFor="tf-false" className="text-xs font-normal">
                          False
                        </FormLabel>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : type === "SHORT_ANSWER" ? (
            <div className="space-y-2">
              <FormField
                control={form.control}
                name="acceptedAnswers"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>
                      Accepted answers
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        {...field}
                        value={field.value ?? ""}
                        placeholder={"Paris\nParis, France"}
                        className="text-xs"
                      />
                    </FormControl>
                    <p className="text-[11px] text-muted-foreground">
                      One per line. Matching ignores case and extra spaces.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="answerPattern"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>
                      Or a wildcard pattern
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        placeholder="hello*"
                        className={FIELD_CLS}
                      />
                    </FormControl>
                    <p className="text-[11px] text-muted-foreground">
                      * matches any run of characters, ? matches one. Regular
                      expressions are not accepted.
                    </p>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ) : type === "FILL_BLANK" ? (
            <FormField
              control={form.control}
              name="gaps"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel className={LABEL_CLS}>Gaps</FormLabel>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="size-9 shrink-0"
                      aria-label="Add a gap"
                      title="Add a gap"
                      onClick={() =>
                        field.onChange([
                          ...(field.value ?? []),
                          { accepted: "" },
                        ])
                      }
                    >
                      <Plus />
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {(field.value ?? []).map((gap, index) => (
                      <div key={index} className="flex items-start gap-1.5">
                        <span className="mt-2 w-4 text-center text-[11px] text-muted-foreground">
                          {index + 1}
                        </span>
                        <Textarea
                          rows={2}
                          value={gap.accepted}
                          placeholder={"mammal\nanimal"}
                          className="min-w-0 flex-1 text-xs"
                          onChange={(e) => {
                            const next = [...(field.value ?? [])];
                            next[index] = { accepted: e.target.value };
                            field.onChange(next);
                          }}
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="size-9 shrink-0"
                          aria-label={`Remove gap ${index + 1}`}
                          onClick={() =>
                            field.onChange(
                              (field.value ?? []).filter(
                                (_, i) => i !== index,
                              ),
                            )
                          }
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    One gap per blank, in order. Each gap scores separately.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : type === "NUMERICAL" ? (
            <div className="grid grid-cols-2 gap-2">
              <FormField
                control={form.control}
                name="numericalValue"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Correct value</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="any"
                        {...field}
                        value={field.value ?? ""}
                        className={FIELD_CLS}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="numericalTolerance"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Tolerance (±)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        step="any"
                        {...field}
                        value={field.value ?? 0}
                        className={FIELD_CLS}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          ) : null}

          <FormField
            control={form.control}
            name="explanation"
            render={() => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>
                  Explanation{" "}
                  <span className="font-normal text-muted-foreground">
                    (shown after submit)
                  </span>
                </FormLabel>
                <RichEditor
                  key={`explanation-${editorEpoch}`}
                  value={explanationRich}
                  placeholder="Explain why the correct answer is correct…"
                  uploadImage={(file) => uploadFile(file, "misc")}
                  onChange={(next) => {
                    setExplanationRich(next);
                    form.setValue("explanation", richDocumentToPlainText(next));
                  }}
                  maxHeightClassName="max-h-36"
                />
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}
