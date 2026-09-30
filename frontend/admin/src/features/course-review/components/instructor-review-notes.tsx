"use client";

import { ArrowRight, CheckCircle2, MessageSquare, RotateCcw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  useResolveReviewComment,
  useReviewComments,
} from "../hooks/use-course-review";

export function InstructorReviewNotes({
  batchId,
  onGoToCurriculum,
}: {
  batchId: string;
  onGoToCurriculum?: () => void;
}) {
  const { data, isLoading } = useReviewComments(batchId);
  const resolve = useResolveReviewComment();

  const comments = data ?? [];
  const open = comments.filter((comment) => !comment.resolvedAt);

  if (isLoading || comments.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-1.5 text-sm">
            <MessageSquare className="size-4" />
            Reviewer notes
          </CardTitle>
          {open.length > 0 && (
            <Badge
              variant="outline"
              className="border-amber-200 bg-amber-100 text-[10px] text-amber-800"
            >
              {open.length} to fix
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {comments.map((comment) => {
            const anchored =
              comment.subjectId !== null || comment.lessonId !== null;
            return (
              <li
                key={comment.commentId}
                className={cn(
                  "rounded-md border px-2.5 py-2 text-xs",
                  comment.resolvedAt
                    ? "border-emerald-200 bg-emerald-50/60"
                    : "border-amber-200 bg-amber-50/60",
                )}
              >
                <p className="whitespace-pre-wrap break-words">{comment.body}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {comment.authorName}
                  {comment.subjectName ? ` · ${comment.subjectName}` : ""}
                  {comment.lessonTitle ? ` › ${comment.lessonTitle}` : ""}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-1.5 text-[11px]"
                    onClick={() =>
                      resolve.mutate({
                        batchId,
                        commentId: comment.commentId,
                        reopen: !!comment.resolvedAt,
                      })
                    }
                  >
                    {comment.resolvedAt ? (
                      <>
                        <RotateCcw className="mr-1 size-3" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-1 size-3" />
                        Mark fixed
                      </>
                    )}
                  </Button>
                  {anchored && onGoToCurriculum && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-1.5 text-[11px] text-primary"
                      onClick={onGoToCurriculum}
                    >
                      <ArrowRight className="mr-1 size-3" />
                      Go to the curriculum
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
