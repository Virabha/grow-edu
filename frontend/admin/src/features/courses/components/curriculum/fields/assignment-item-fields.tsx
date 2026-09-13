"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ClipboardList } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  DatePicker,
  formatDateOnly,
  parseDateOnly,
} from "@/components/ui/date-picker";
import { getApiError } from "@/lib/api/errors";
import {
  useAssignments,
  useAssignment,
  useCreateAssignment,
  useUpdateAssignment,
} from "@/features/assignments/hooks/use-assignments";
import type { AssignmentSubmissionType } from "@/features/assignments/api/assignments.api";
import type { ItemFieldsProps } from "./shared";

const SUBMISSION_TYPE_LABELS: Record<AssignmentSubmissionType, string> = {
  FILE: "File upload",
  TEXT: "Text entry",
  LINK: "URL link",
};

const FIELD_CLS = "h-9";
const LABEL_CLS = "text-xs font-medium";

const createSchema = z.object({
  title: z.string().min(1, "Title is required"),
  submissionType: z.enum(["FILE", "TEXT", "LINK"]),
  maxMarks: z.coerce.number().int().min(1, "At least 1 mark"),
  passMarks: z.coerce.number().int().min(0, "Cannot be negative"),
  instructions: z.string().optional(),
  dueAt: z.string().optional(),
});

type CreateValues = z.infer<typeof createSchema>;

const settingsSchema = z.object({
  title: z.string().min(1, "Title is required"),
  submissionType: z.enum(["FILE", "TEXT", "LINK"]),
  maxMarks: z.coerce.number().int().min(1, "At least 1 mark"),
  passMarks: z.coerce.number().int().min(0, "Cannot be negative"),
  instructions: z.string().optional(),
  dueAt: z.string().optional(),
});

type SettingsValues = z.infer<typeof settingsSchema>;

function CreateAssignmentForm({
  batchId,
  lessonTitle,
  onCreated,
}: {
  batchId: string;
  lessonTitle: string;
  onCreated: (assignmentId: string) => void;
}) {
  const createMutation = useCreateAssignment();
  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      title: lessonTitle,
      submissionType: "FILE",
      maxMarks: 100,
      passMarks: 40,
      instructions: "",
      dueAt: "",
    },
  });

  async function onSubmit(values: CreateValues) {
    try {
      const assignment = await createMutation.mutateAsync({
        ...values,
        batchId,
        instructions: values.instructions || undefined,
        dueAt: values.dueAt || undefined,
      });
      onCreated(assignment.id);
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
        <FormField
          control={form.control}
          name="submissionType"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Submission type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className={FIELD_CLS}>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="FILE">File upload</SelectItem>
                  <SelectItem value="TEXT">Text entry</SelectItem>
                  <SelectItem value="LINK">URL link</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="maxMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Max marks</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="passMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Pass marks</FormLabel>
                <FormControl>
                  <Input type="number" min={0} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="dueAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Due date</FormLabel>
              <FormControl>
                <DatePicker
                  id={field.name}
                  value={parseDateOnly(field.value ?? "")}
                  onChange={(date) =>
                    field.onChange(date ? formatDateOnly(date) : "")
                  }
                  className={FIELD_CLS}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Brief (instructions)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value ?? ""}
                  rows={3}
                  placeholder="What learners need to submit and how they will be graded…"
                  className="text-xs"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button
          type="submit"
          className="h-9 w-full"
          disabled={createMutation.isLoading}
        >
          {createMutation.isLoading ? "Creating…" : "Create assignment"}
        </Button>
      </form>
    </Form>
  );
}

function LinkAssignmentSection({ onLinked }: { onLinked: (assignmentId: string) => void }) {
  const { data, isLoading } = useAssignments();
  const items = data?.data ?? [];
  const [selectedId, setSelectedId] = useState("");

  return (
    <div className="flex items-end gap-2">
      <div className="min-w-0 flex-1 space-y-1">
        <p className={LABEL_CLS}>Existing assignment</p>
        <Select value={selectedId} onValueChange={setSelectedId} disabled={isLoading}>
          <SelectTrigger className={FIELD_CLS}>
            <SelectValue
              placeholder={
                isLoading
                  ? "Loading…"
                  : items.length === 0
                    ? "No assignments found"
                    : "Pick an assignment"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {items.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.title}
                {a.batchTitle ? ` (${a.batchTitle})` : ""}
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

function AssignmentSettings({
  assignmentId,
  title,
  submissionType,
  maxMarks,
  passMarks,
  instructions,
  dueAt,
}: {
  assignmentId: string;
  title: string;
  submissionType: AssignmentSubmissionType;
  maxMarks: number;
  passMarks: number;
  instructions: string | null;
  dueAt: string | null;
}) {
  const updateMutation = useUpdateAssignment();
  const form = useForm<SettingsValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      title,
      submissionType,
      maxMarks,
      passMarks,
      instructions: instructions ?? "",
      dueAt: dueAt ? dueAt.split("T")[0] : "",
    },
  });

  useEffect(() => {
    form.reset({
      title,
      submissionType,
      maxMarks,
      passMarks,
      instructions: instructions ?? "",
      dueAt: dueAt ? dueAt.split("T")[0] : "",
    });
  }, [form, title, submissionType, maxMarks, passMarks, instructions, dueAt]);

  async function onSubmit(values: SettingsValues) {
    try {
      await updateMutation.mutateAsync({
        id: assignmentId,
        dto: {
          title: values.title,
          submissionType: values.submissionType,
          maxMarks: values.maxMarks,
          passMarks: values.passMarks,
          instructions: values.instructions || undefined,
          dueAt: values.dueAt || null,
        },
      });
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
        <FormField
          control={form.control}
          name="submissionType"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Submission type</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className={FIELD_CLS}>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="FILE">File upload</SelectItem>
                  <SelectItem value="TEXT">Text entry</SelectItem>
                  <SelectItem value="LINK">URL link</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="maxMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Max marks</FormLabel>
                <FormControl>
                  <Input type="number" min={1} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="passMarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Pass marks</FormLabel>
                <FormControl>
                  <Input type="number" min={0} {...field} className={FIELD_CLS} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="dueAt"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Due date</FormLabel>
              <FormControl>
                <DatePicker
                  id={field.name}
                  value={parseDateOnly(field.value ?? "")}
                  onChange={(date) =>
                    field.onChange(date ? formatDateOnly(date) : "")
                  }
                  className={FIELD_CLS}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="instructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Brief (instructions)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  value={field.value ?? ""}
                  rows={3}
                  placeholder="What learners need to submit and how they will be graded…"
                  className="text-xs"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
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

export function AssignmentItemFields({
  batchId,
  lesson,
  editable,
  commit,
}: ItemFieldsProps) {
  const { data: assignment, isLoading } = useAssignment(lesson.assignmentId);

  function handleCreated(id: string) {
    commit({ assignmentId: id });
  }

  function handleLinked(id: string) {
    commit({ assignmentId: id });
  }

  if (!lesson.assignmentId) {
    if (!editable) {
      return (
        <div className="space-y-2">
          <p className={LABEL_CLS}>Assignment</p>
          <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <ClipboardList className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">No assignment linked.</p>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        <p className={LABEL_CLS}>Assignment</p>
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="size-3 shrink-0" />
          No assignment linked — this item will show as incomplete.
        </p>
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">Create an assignment for this item</p>
          <CreateAssignmentForm
            batchId={batchId}
            lessonTitle={lesson.title}
            onCreated={handleCreated}
          />
        </div>
        <div className="flex items-center gap-2">
          <Separator className="flex-1" />
          <span className="text-[11px] text-muted-foreground">or link an existing assignment</span>
          <Separator className="flex-1" />
        </div>
        <LinkAssignmentSection onLinked={handleLinked} />
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        <p className={LABEL_CLS}>Assignment</p>
        <p className="text-xs text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="space-y-2">
        <p className={LABEL_CLS}>Assignment</p>
        <p className="text-xs text-muted-foreground">Failed to load assignment data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className={LABEL_CLS}>Assignment — {assignment.title}</p>
      {editable ? (
        <AssignmentSettings
          assignmentId={assignment.id}
          title={assignment.title}
          submissionType={assignment.submissionType}
          maxMarks={assignment.maxMarks}
          passMarks={assignment.passMarks}
          instructions={assignment.instructions}
          dueAt={assignment.dueAt}
        />
      ) : (
        <div className="space-y-1 rounded-lg border border-border p-3 text-xs">
          <p className="font-medium">{assignment.title}</p>
          <p className="text-muted-foreground">
            {assignment.maxMarks} marks &middot; pass {assignment.passMarks} &middot;{" "}
            {SUBMISSION_TYPE_LABELS[assignment.submissionType]}
          </p>
          {assignment.dueAt && (
            <p className="text-muted-foreground">
              Due {new Date(assignment.dueAt).toLocaleDateString()}
            </p>
          )}
          {assignment.instructions && (
            <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
              {assignment.instructions}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
