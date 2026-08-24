"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Plus, Pencil, Trash2, ListChecks } from "lucide-react";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { getApiError } from "@/lib/api/errors";
import {
  useBatchQuizzes,
  useBatchQuiz,
  useCreateBatchQuiz,
  useUpdateBatchQuiz,
  useDeleteQuizQuestion,
} from "@/features/batches/hooks/use-batches";
import { QuestionFormDialog } from "@/features/batches/components/question-form-dialog";
import type { QuizQuestion, QuizQuestionType } from "@/features/batches/types";
import type { ItemFieldsProps } from "./shared";

const QUESTION_TYPE_LABELS: Record<QuizQuestionType, string> = {
  MCQ_SINGLE: "MCQ — single",
  MCQ_MULTI: "MCQ — multiple",
  TRUE_FALSE: "True / false",
  NUMERICAL: "Numerical",
  SHORT_ANSWER: "Short answer",
  FILL_BLANK: "Fill in the blank",
};

const FIELD_CLS = "h-9";
const LABEL_CLS = "text-xs font-medium";

const createSchema = z.object({
  title: z.string().min(1, "Title is required"),
  durationMinutes: z.coerce.number().int().min(1, "At least 1 minute"),
  maxAttempts: z.coerce.number().int().min(1, "At least 1 attempt"),
  negativeMarkPercent: z.coerce.number().min(0).max(100),
  passingPercent: z.coerce.number().min(0).max(100),
});

type CreateValues = z.infer<typeof createSchema>;

const settingsSchema = z.object({
  durationMinutes: z.coerce.number().int().min(1, "At least 1 minute"),
  maxAttempts: z.coerce.number().int().min(1, "At least 1 attempt"),
  passingPercent: z.coerce.number().min(0).max(100),
});

type SettingsValues = z.infer<typeof settingsSchema>;

function CreateQuizForm({
  batchId,
  lessonTitle,
  onCreated,
}: {
  batchId: string;
  lessonTitle: string;
  onCreated: (quizId: string) => void;
}) {
  const createMutation = useCreateBatchQuiz(batchId);
  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      title: lessonTitle,
      durationMinutes: 30,
      maxAttempts: 1,
      negativeMarkPercent: 0,
      passingPercent: 40,
    },
  });

  async function onSubmit(values: CreateValues) {
    try {
      const quiz = await createMutation.mutateAsync(values);
      onCreated(quiz.quizId);
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Title</FormLabel>
              <FormControl>
                <Input {...field} className={FIELD_CLS} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="durationMinutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Duration (min)</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="maxAttempts"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Max attempts</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="negativeMarkPercent"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Negative mark %</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    {...field}
                    className={FIELD_CLS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="passingPercent"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Pass mark %</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    {...field}
                    className={FIELD_CLS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <Button
          type="submit"
          className="h-9 w-full"
          disabled={createMutation.isLoading}
        >
          {createMutation.isLoading ? "Creating…" : "Create quiz"}
        </Button>
      </form>
    </Form>
  );
}

function LinkQuizSection({
  batchId,
  onLinked,
}: {
  batchId: string;
  onLinked: (quizId: string) => void;
}) {
  const { data: quizzes, isLoading } = useBatchQuizzes(batchId);
  const [selectedId, setSelectedId] = useState("");

  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1 space-y-1">
        <p className={LABEL_CLS}>Existing quiz</p>
        <Select
          value={selectedId}
          onValueChange={setSelectedId}
          disabled={isLoading}
        >
          <SelectTrigger className={FIELD_CLS}>
            <SelectValue
              placeholder={
                isLoading
                  ? "Loading…"
                  : (quizzes ?? []).length === 0
                    ? "No quizzes in this batch"
                    : "Pick a quiz"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {(quizzes ?? []).map((q) => (
              <SelectItem key={q.quizId} value={q.quizId}>
                {q.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button
        variant="outline"
        className="h-9"
        disabled={!selectedId}
        onClick={() => {
          if (selectedId) onLinked(selectedId);
        }}
      >
        Link
      </Button>
    </div>
  );
}

function QuizSettings({
  batchId,
  quizId,
  durationMinutes,
  maxAttempts,
  passingPercent,
}: {
  batchId: string;
  quizId: string;
  durationMinutes: number;
  maxAttempts: number;
  passingPercent: string;
}) {
  const updateMutation = useUpdateBatchQuiz(batchId);
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      durationMinutes,
      maxAttempts,
      passingPercent: Number(passingPercent),
    },
  });

  useEffect(() => {
    form.reset({
      durationMinutes,
      maxAttempts,
      passingPercent: Number(passingPercent),
    });
  }, [form, durationMinutes, maxAttempts, passingPercent]);

  async function onSubmit(values: SettingsValues) {
    try {
      await updateMutation.mutateAsync({ quizId, dto: values });
    } catch (err) {
      toast.error(getApiError(err).message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <FormField
            control={form.control}
            name="durationMinutes"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Duration (min)</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="maxAttempts"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Max attempts</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="passingPercent"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Pass %</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    {...field}
                    className={FIELD_CLS}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {form.formState.isDirty && (
          <Button
            type="submit"
            variant="outline"
            className="h-9"
            disabled={updateMutation.isLoading}
          >
            {updateMutation.isLoading ? "Saving…" : "Save settings"}
          </Button>
        )}
      </form>
    </Form>
  );
}

function QuestionRow({
  question,
  batchId,
  quizId,
}: {
  question: QuizQuestion;
  batchId: string;
  quizId: string;
}) {
  const deleteMutation = useDeleteQuizQuestion(batchId, quizId);
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <div className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs">
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{question.prompt}</p>
          <p className="text-muted-foreground">
            {QUESTION_TYPE_LABELS[question.type]} &middot;{" "}
            {question.marks} mark{Number(question.marks) !== 1 ? "s" : ""}
          </p>
        </div>
        <Button
          size="icon"
          variant="ghost"
          className="size-9 shrink-0"
          aria-label="Edit question"
          onClick={() => setEditing(true)}
        >
          <Pencil />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="size-9 shrink-0 text-destructive"
          aria-label="Delete question"
          onClick={() => setConfirmDelete(true)}
          disabled={deleteMutation.isLoading}
        >
          <Trash2 />
        </Button>
      </div>
      <QuestionFormDialog
        batchId={batchId}
        quizId={quizId}
        open={editing}
        onOpenChange={setEditing}
        question={question}
      />
      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete question"
        description="This question will be permanently removed from the quiz."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteMutation.mutate(question.questionId)}
      />
    </>
  );
}

export function QuizItemFields({ batchId, lesson, commit }: ItemFieldsProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const { data: quiz, isLoading: quizLoading } = useBatchQuiz(
    batchId,
    lesson.quizId ?? null,
  );

  function handleCreated(quizId: string) {
    commit({ quizId });
  }

  function handleLinked(quizId: string) {
    commit({ quizId });
  }

  if (!lesson.quizId) {
    return (
      <div className="space-y-3">
        <p className={LABEL_CLS}>Quiz</p>
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="size-3 shrink-0" />
          No quiz linked — this item will show as incomplete.
        </p>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Create a quiz for this item</p>
          <CreateQuizForm
            batchId={batchId}
            lessonTitle={lesson.title}
            onCreated={handleCreated}
          />
        </div>
        <div className="flex items-center gap-2">
          <Separator className="flex-1" />
          <span className="text-[11px] text-muted-foreground">
            or link an existing quiz
          </span>
          <Separator className="flex-1" />
        </div>
        <LinkQuizSection batchId={batchId} onLinked={handleLinked} />
      </div>
    );
  }

  if (quizLoading) {
    return (
      <div className="space-y-2">
        <p className={LABEL_CLS}>Quiz</p>
        <p className="text-xs text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="space-y-2">
        <p className={LABEL_CLS}>Quiz</p>
        <p className="text-xs text-muted-foreground">Failed to load quiz data.</p>
      </div>
    );
  }

  const questions = quiz.questions;

  return (
    <div className="space-y-3">
      <p className={LABEL_CLS}>Quiz — {quiz.title}</p>
      <QuizSettings
        batchId={batchId}
        quizId={quiz.quizId}
        durationMinutes={quiz.durationMinutes}
        maxAttempts={quiz.maxAttempts}
        passingPercent={quiz.passingPercent}
      />
      <Separator />
      <div className="flex items-center justify-between gap-2">
        <p className={LABEL_CLS}>Questions ({questions.length})</p>
        <Button
          size="icon"
          variant="ghost"
          className="size-9 shrink-0"
          aria-label="Add question"
          title="Add question"
          onClick={() => setAddDialogOpen(true)}
        >
          <Plus />
        </Button>
      </div>
      {questions.length === 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3">
          <ListChecks className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">
            No questions yet. Use + to add the first one.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {questions.map((q) => (
            <QuestionRow
              key={q.questionId}
              question={q}
              batchId={batchId}
              quizId={quiz.quizId}
            />
          ))}
        </div>
      )}
      <QuestionFormDialog
        batchId={batchId}
        quizId={quiz.quizId}
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        nextOrder={questions.length}
      />
    </div>
  );
}
