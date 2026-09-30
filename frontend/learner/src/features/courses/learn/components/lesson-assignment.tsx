"use client";

import { useCallback, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  ClipboardList,
  FileText,
  FileUp,
  Link2,
  Loader2,
  Send,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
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

const ALL_SUBMIT_TYPES: AssignmentSubmitType[] = ["TEXT", "FILE", "LINK"];

interface FileState {
  phase: "idle" | "uploading" | "uploaded" | "error";
  key?: string;
  name?: string;
  errorMsg?: string;
}

export function AssignmentContent({
  lesson,
  nextLesson,
  onSelectLesson,
  onMarkComplete,
  isMarkingComplete,
}: {
  lesson: LessonDetail;
  nextLesson: { lessonId: string; title: string } | null;
  onSelectLesson: (id: string) => void;
  onMarkComplete: () => void;
  isMarkingComplete: boolean;
}) {
  const assignmentId = lesson.assignmentId;
  const { data: brief } = useAssignmentBrief(assignmentId);
  const [chosenType, setChosenType] = useState<AssignmentSubmitType | null>(null);
  const [textAnswer, setTextAnswer] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [fileState, setFileState] = useState<FileState>({ phase: "idle" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const submitType: AssignmentSubmitType =
    chosenType ?? brief?.submissionType ?? "TEXT";

  const handleSubmit = useCallback(async () => {
    if (!assignmentId) return;
    if (submitType === "TEXT" && !textAnswer.trim()) {
      toast.error("Write your answer before submitting.");
      return;
    }
    if (submitType === "LINK" && !linkUrl.trim()) {
      toast.error("Add the link to your work before submitting.");
      return;
    }
    if (submitType === "FILE" && fileState.phase !== "uploaded") {
      toast.error("Upload your file before submitting.");
      return;
    }
    setIsSubmitting(true);
    try {
      if (submitType === "TEXT") {
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "TEXT",
          textAnswer: textAnswer.trim(),
        });
      } else if (submitType === "LINK") {
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "LINK",
          linkUrl: linkUrl.trim(),
        });
      } else {
        await coursePlayerApi.submitAssignment(assignmentId, {
          submissionType: "FILE",
          fileKey: fileState.key,
        });
      }
      setSubmitted(true);
      onMarkComplete();
      toast.success("Assignment submitted successfully.");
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

  if (submitted) {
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
        {nextLesson ? (
          <Button
            type="button"
            size="sm"
            onClick={() => onSelectLesson(nextLesson.lessonId)}
            className="gap-1.5"
          >
            Continue to next lesson
          </Button>
        ) : null}
      </div>
    );
  }

  const TAB_META: Record<
    AssignmentSubmitType,
    { label: string; icon: LucideIcon }
  > = {
    TEXT: { label: "Written answer", icon: FileText },
    FILE: { label: "Upload file", icon: FileUp },
    LINK: { label: "URL submission", icon: Link2 },
  };

  const offeredTypes: AssignmentSubmitType[] =
    brief !== undefined ? [brief.submissionType] : ALL_SUBMIT_TYPES;
  const instructions = brief?.instructions?.trim() || lesson.description;
  const activeMeta = TAB_META[submitType];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 md:py-8">
      <h2 className="mb-1 text-xl font-semibold">{brief?.title ?? lesson.title}</h2>
      {instructions ? (
        <p className="mb-6 text-sm leading-relaxed text-muted-foreground">
          {instructions}
        </p>
      ) : null}
      {offeredTypes.length > 1 ? (
        <div className="mb-4 flex gap-1 rounded-lg border border-border bg-muted/30 p-1">
          {offeredTypes.map((id) => {
            const { label, icon: Icon } = TAB_META[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setChosenType(id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  submitType === id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" />
                {label}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/30 px-2.5 py-1 text-xs font-medium text-muted-foreground">
          <activeMeta.icon className="size-3.5" />
          {activeMeta.label}
        </p>
      )}
      {submitType === "TEXT" && (
        <textarea
          value={textAnswer}
          onChange={(e) => setTextAnswer(e.target.value)}
          placeholder="Write your answer here…"
          rows={10}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm leading-relaxed placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      )}
      {submitType === "FILE" && (
        <div className="space-y-3">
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
      {submitType === "LINK" && (
        <input
          type="url"
          value={linkUrl}
          onChange={(e) => setLinkUrl(e.target.value)}
          placeholder="https://…"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      )}
      <div className="mt-4 flex items-center justify-end gap-2">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isSubmitting || isMarkingComplete}
          className="gap-1.5"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Send className="size-4" />
          )}
          Submit assignment
        </Button>
      </div>
    </div>
  );
}
