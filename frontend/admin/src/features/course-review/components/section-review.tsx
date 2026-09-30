"use client";

import { useState } from "react";
import {
  CheckCircle2,
  MessageSquarePlus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { CourseSubject } from "@/features/courses/types";
import {
  useAddReviewComment,
  useDeleteReviewComment,
  useResolveReviewComment,
  useReviewComments,
} from "../hooks/use-course-review";
import type { ReviewComment } from "../types";

function CommentList({
  batchId,
  comments,
  canModerate,
}: {
  batchId: string;
  comments: ReviewComment[];
  canModerate: boolean;
}) {
  const resolve = useResolveReviewComment();
  const remove = useDeleteReviewComment();

  if (comments.length === 0) return null;

  return (
    <ul className="mt-2 space-y-2">
      {comments.map((comment) => (
        <li
          key={comment.commentId}
          className={cn(
            "rounded-md border px-2.5 py-2 text-xs",
            comment.resolvedAt
              ? "border-emerald-200 bg-emerald-50/60"
              : "border-amber-200 bg-amber-50/60",
          )}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="whitespace-pre-wrap break-words">{comment.body}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {comment.authorName}
                {comment.lessonTitle ? ` · on “${comment.lessonTitle}”` : ""}
                {comment.resolvedAt ? " · resolved" : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="size-6"
                title={comment.resolvedAt ? "Reopen" : "Mark resolved"}
                aria-label={comment.resolvedAt ? "Reopen note" : "Mark note resolved"}
                onClick={() =>
                  resolve.mutate({
                    batchId,
                    commentId: comment.commentId,
                    reopen: !!comment.resolvedAt,
                  })
                }
              >
                {comment.resolvedAt ? (
                  <RotateCcw className="size-3" />
                ) : (
                  <CheckCircle2 className="size-3" />
                )}
              </Button>
              {canModerate && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-6"
                  aria-label="Delete note"
                  onClick={() =>
                    remove.mutate({ batchId, commentId: comment.commentId })
                  }
                >
                  <Trash2 className="size-3" />
                </Button>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CommentComposer({
  batchId,
  subjectId,
  lessonId,
  placeholder,
}: {
  batchId: string;
  subjectId?: string;
  lessonId?: string;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const add = useAddReviewComment();

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="mt-1 h-7 text-xs text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <MessageSquarePlus className="mr-1.5 size-3.5" />
        Add a note
      </Button>
    );
  }

  return (
    <div className="mt-2 space-y-2">
      <Textarea
        rows={2}
        autoFocus
        value={body}
        placeholder={placeholder}
        onChange={(event) => setBody(event.target.value)}
        className="text-xs"
      />
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          className="h-7 text-xs"
          disabled={!body.trim() || add.isLoading}
          onClick={() =>
            add.mutate(
              { batchId, payload: { body: body.trim(), subjectId, lessonId } },
              {
                onSuccess: () => {
                  setBody("");
                  setOpen(false);
                },
              },
            )
          }
        >
          Add note
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs"
          onClick={() => {
            setBody("");
            setOpen(false);
          }}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function SectionReview({
  batchId,
  curriculum,
  canModerate = true,
}: {
  batchId: string;
  curriculum: CourseSubject[] | undefined;
  canModerate?: boolean;
}) {
  const { data: comments } = useReviewComments(batchId);
  const all = comments ?? [];

  const courseLevel = all.filter((c) => !c.subjectId && !c.lessonId);
  const forSubject = (subjectId: string) =>
    all.filter((c) => c.subjectId === subjectId && !c.lessonId);
  const forLesson = (lessonId: string) =>
    all.filter((c) => c.lessonId === lessonId);

  const openCount = all.filter((c) => !c.resolvedAt).length;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Notes on the whole course</p>
          {openCount > 0 && (
            <Badge
              variant="outline"
              className="border-amber-200 bg-amber-100 text-[10px] text-amber-800"
            >
              {openCount} open
            </Badge>
          )}
        </div>
        <CommentList
          batchId={batchId}
          comments={courseLevel}
          canModerate={canModerate}
        />
        {canModerate && (
          <CommentComposer
            batchId={batchId}
            placeholder="Something that applies to the course as a whole…"
          />
        )}
      </div>

      {!curriculum || curriculum.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          There are no sections to comment on. The author has to add a section
          and at least one item before this course can be reviewed.
        </p>
      ) : (
        curriculum.map((subject) => {
          const subjectComments = forSubject(subject.subjectId);
          const subjectOpen = subjectComments.filter((c) => !c.resolvedAt).length;
          return (
            <div
              key={subject.subjectId}
              className="rounded-lg border border-border p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{subject.name}</p>
                <div className="flex items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">
                    {subject.lessons.length} lesson
                    {subject.lessons.length === 1 ? "" : "s"}
                  </span>
                  {subjectOpen > 0 && (
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-100 text-[10px] text-amber-800"
                    >
                      {subjectOpen} open
                    </Badge>
                  )}
                </div>
              </div>

              <CommentList
                batchId={batchId}
                comments={subjectComments}
                canModerate={canModerate}
              />
              {canModerate && (
                <CommentComposer
                  batchId={batchId}
                  subjectId={subject.subjectId}
                  placeholder={`What needs changing in “${subject.name}”?`}
                />
              )}

              {subject.lessons.length > 0 && (
                <ul className="mt-3 space-y-2 border-t border-border pt-2">
                  {subject.lessons.map((lesson) => {
                    const lessonComments = forLesson(lesson.lessonId);
                    return (
                      <li key={lesson.lessonId} className="rounded-md px-1 py-1">
                        <div className="flex items-center gap-2">
                          <span className="flex-1 truncate text-xs">
                            {lesson.title}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] font-normal"
                          >
                            {lesson.type}
                          </Badge>
                          <Badge
                            variant="outline"
                            className="text-[10px] font-normal"
                          >
                            {lesson.status}
                          </Badge>
                        </div>
                        <CommentList
                          batchId={batchId}
                          comments={lessonComments}
                          canModerate={canModerate}
                        />
                        {canModerate && (
                          <CommentComposer
                            batchId={batchId}
                            subjectId={subject.subjectId}
                            lessonId={lesson.lessonId}
                            placeholder={`Note on “${lesson.title}”…`}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
