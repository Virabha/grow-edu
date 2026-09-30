"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAssignmentBrief } from "@/lib/hooks/use-course-player";
import type {
  AssignmentSubmissionType,
  LessonDetail,
} from "@/lib/api/services/course-player";
import { coursePlayerApi } from "@/lib/api/services/course-player";
import { learnerMessage } from "../lib/learn-helpers";
import { PlaceholderStage } from "./lesson-stages";

type AssignmentSubmitType = AssignmentSubmissionType;

const TYPE_META: Record<
  AssignmentSubmitType,
  { label: string; icon: LucideIcon; expectation: string; emptyError: string }
> = {
  TEXT: {
    label: "Written answer",
    icon: FileText,
    expectation: "Your instructor is asking for a written answer typed below.",
    emptyError: "Write your answer before submitting.",
  },
  FILE: {
    label: "File upload",
    icon: FileUp,
    expectation: "Your instructor is asking you to upload a file.",
    emptyError: "Upload your file before submitting.",
  },
  LINK: {
    label: "Link to your work",
    icon: Link2,
    expectation:
      "Your instructor is asking for a link to your work, not a written answer.",
    emptyError: "Add the link to your work before submitting.",
  },
};

interface FileState {
  phase: "idle" | "uploading" | "uploaded" | "error";
  key?: string;
  name?: string;
  errorMsg?: string;
}

export function AssignmentContent({
  lesson,
  onMarkComplete,
  isMarkingComplete,
}: {
  lesson: LessonDetail;
  onMarkComplete: () => void;
  isMarkingComplete: boolean;
}) {
  const assignmentId = lesson.assignmentId;
  const {
    data: brief,
    isPending,
    isError,
    error,
  } = useAssignmentBrief(assignmentId);
  const [textAnswer, setTextAnswer] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [fileState, setFileState] = useState<FileState>({ phase: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTextAnswer("");
    setLinkUrl("");
    setFileState({ phase: "idle" });
    setJustSubmitted(false);
  }, [assignmentId]);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFileState({ phase: "uploading", name: file.name });
      try {
        const result = await coursePlayerApi.uploadAssignmentFile(file);
        setFileState({ phase: "uploaded", key: result.key, name: file.name });
      } catch (err) {
        setFileState({
          phase: "error",
          name: file.name,
          errorMsg: learnerMessage(err, "We could not upload that file."),
        });
      }
    },
    [],
  );

  const submitType = brief?.submissionType ?? null;

  const handleSubmit = useCallback(async () => {
    if (!assignmentId || !submitType) return;
    setIsSubmitting(true);
    try {
      if (submitType === "TEXT") {
        const body = textAnswer.trim();
        if (!body) {
          toast.error(TYPE_META.TEXT.emptyError);
          return;
        }
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "TEXT",
          textAnswer: body,
        });
      } else if (submitType === "LINK") {
        const url = linkUrl.trim();
        if (!url) {
          toast.error(TYPE_META.LINK.emptyError);
          return;
        }
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "LINK",
          linkUrl: url,
        });
      } else {
        if (fileState.phase !== "uploaded" || !fileState.key) {
          toast.error(TYPE_META.FILE.emptyError);
          return;
        }
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "FILE",
          fileKey: fileState.key,
        });
      }
      setJustSubmitted(true);
      onMarkComplete();
    } catch (err) {
      toast.error(learnerMessage(err, "We could not submit your assignment."));
    } finally {
      setIsSubmitting(false);
    }
  }, [assignmentId, submitType, textAnswer, linkUrl, fileState, onMarkComplete]);

  if (!assignmentId) {
    return (
      <PlaceholderStage
        icon={ClipboardList}
        title={lesson.title}
        subtitle="No assignment linked to this lesson."
      />
    );
  }

  if (isPending) {
    return (
      <PlaceholderStage
        icon={Loader2}
        title={lesson.title}
        subtitle="Loading the assignment brief…"
      />
    );
  }

  if (isError || !brief) {
    return (
      <PlaceholderStage
        icon={AlertTriangle}
        title={lesson.title}
        subtitle={learnerMessage(
          error,
          "We could not load this assignment. Refresh the page to try again.",
        )}
        live
      />
    );
  }

  const meta = TYPE_META[brief.submissionType];
  const TypeIcon = meta.icon;
  const previous = brief.latestSubmission;
  const locked = previous !== null && !brief.allowResubmission;

  if (justSubmitted) {
    return (
      <div className="flex min-h-[12rem] w-full flex-col items-center justify-center gap-4 bg-muted/40 px-4 py-10 text-center">
        <div className="flex size-12 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="size-6" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold text-foreground">Assignment submitted</p>
          <p className="text-sm text-muted-foreground">
            Your submission has been received. Your instructor will review it.
          </p>
        </div>
      </div>
    );
  }

  const instructions = brief.instructions?.trim() || null;
  const note = lesson.description?.trim() || null;
  const extraNote = note && note !== instructions ? note : null;

  return (
    <div className="mx-auto w-full max-w-2xl px-4">
      <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Assignment
      </p>
      <h2 className="mt-1 text-lg font-semibold leading-snug">{brief.title || lesson.title}</h2>
      {instructions ? (
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {instructions}
        </p>
      ) : null}
      <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-border bg-muted/30 px-3 py-2.5">
        <TypeIcon className="mt-0.5 size-4 shrink-0 text-primary" />
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-foreground">
            Submission format: {meta.label}
          </p>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {meta.expectation}
          </p>
        </div>
      </div>
      {previous ? (
        <p className="mt-4 rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
          You submitted attempt {previous.attemptNo} already
          {previous.marks !== null
            ? ` · graded ${previous.marks}/${brief.maxMarks}`
            : ` · status ${previous.status.toLowerCase()}`}
          {locked ? ". This assignment does not allow another attempt." : "."}
        </p>
      ) : null}
      {locked ? null : (
        <>
          {brief.submissionType === "TEXT" && (
            <textarea
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              placeholder="Write your answer here…"
              rows={10}
              className="mt-4 w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            />
          )}
          {brief.submissionType === "FILE" && (
            <div className="mt-4 space-y-3">
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => e.key === "Enter" && fileInputRef.current?.click()}
                className="flex min-h-[7rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-border bg-muted/20 px-4 py-6 transition-colors hover:border-primary/40 hover:bg-muted/40"
              >
                <FileUp className="size-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {fileState.name ?? "Click to choose a file"}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                className="sr-only"
                onChange={handleFileChange}
              />
              {fileState.phase === "uploading" && (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin" />
                  Uploading…
                </p>
              )}
              {fileState.phase === "uploaded" && (
                <p className="flex items-center gap-1.5 text-sm text-emerald-600">
                  <CheckCircle2 className="size-3.5" />
                  {fileState.name} uploaded
                </p>
              )}
              {fileState.phase === "error" && (
                <p className="text-sm text-destructive">{fileState.errorMsg}</p>
              )}
            </div>
          )}
          {brief.submissionType === "LINK" ? (
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://…"
                className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <SubmitButton
                busy={isSubmitting || isMarkingComplete}
                label={previous ? "Submit new attempt" : "Submit assignment"}
                onClick={handleSubmit}
              />
            </div>
          ) : (
            <div className="mt-4">
              <SubmitButton
                busy={isSubmitting || isMarkingComplete}
                label={previous ? "Submit new attempt" : "Submit assignment"}
                onClick={handleSubmit}
              />
            </div>
          )}
        </>
      )}
      {extraNote ? (
        <p className="mt-4 border-t border-border pt-3 text-sm leading-relaxed text-muted-foreground">
          {extraNote}
        </p>
      ) : null}
      </div>
    </div>
  );
}

function SubmitButton({
  busy,
  label,
  onClick,
}: {
  busy: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <Button type="button" onClick={onClick} disabled={busy} className="shrink-0 gap-1.5">
      {busy ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
      {label}
    </Button>
  );
}
