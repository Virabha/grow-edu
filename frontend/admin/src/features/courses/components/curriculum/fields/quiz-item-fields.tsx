"use client";

import Link from "next/link";
import { ExternalLink, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ItemFieldsProps } from "./shared";

export function QuizItemFields({ batchId, lesson }: ItemFieldsProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Quiz</p>
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3">
        <ListChecks className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          {lesson.quizId
            ? "This item points at a quiz. Questions are edited in the quiz builder."
            : "This item is not linked to a quiz yet."}
        </p>
      </div>
      {lesson.quizId && (
        <Button asChild size="sm" variant="outline">
          <Link
            href={`/admin/batches/${batchId}/quizzes/${lesson.quizId}`}
            target="_blank"
            rel="noreferrer"
          >
            <ExternalLink className="mr-1.5 size-3.5" />
            Open the quiz builder
          </Link>
        </Button>
      )}
    </div>
  );
}
