"use client";

import { CheckCircle2, MessageSquare, RotateCcw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  useResolveReviewComment,
  useReviewComments,
} from "../hooks/use-course-review";

export function InstructorReviewNotes({ batchId }: { batchId: string }) {
  const { data, isLoading } = useReviewComments(batchId);
  const resolve = useResolveReviewComment();

  const comments = data ?? [];
  const open = comments.filter((comment) => !comment.resolvedAt);

  if (isLoading) {
    return <Skeleton className="h-40 w-full rounded-xl" />;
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
        {comments.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No notes yet. When a reviewer asks for changes they will appear
            here, attached to the section they are about.
          </p>
        ) : (
          <ul className="space-y-2">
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
                <p className="whitespace-pre-wrap break-words">{comment.body}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {comment.authorName}
                  {comment.subjectName ? ` · ${comment.subjectName}` : ""}
                  {comment.lessonTitle ? ` › ${comment.lessonTitle}` : ""}
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-1 h-6 px-1.5 text-[11px]"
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
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
