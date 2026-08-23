"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import type { ItemFieldsProps } from "./shared";

interface Assignment {
  id: string;
  title: string;
  instructions: string | null;
  dueAt: string | null;
  maxMarks: number;
  submissionType: string;
}

export function AssignmentItemFields({ lesson }: ItemFieldsProps) {
  const [assignment, setAssignment] = useState<Assignment | null>(null);

  useEffect(() => {
    if (!lesson.assignmentId) return;
    let cancelled = false;
    apiClient
      .get<Assignment>(`/assignments/${lesson.assignmentId}`)
      .then((response) => {
        if (!cancelled) setAssignment(response.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [lesson.assignmentId]);

  if (!lesson.assignmentId) {
    return (
      <p className="text-xs text-muted-foreground">
        This item is not linked to an assignment yet.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Assignment</p>
      {assignment ? (
        <div className="space-y-1 rounded-lg border border-border p-3 text-xs">
          <p className="font-medium">{assignment.title}</p>
          <p className="text-muted-foreground">
            {assignment.maxMarks} marks · {assignment.submissionType}
            {assignment.dueAt
              ? ` · due ${new Date(assignment.dueAt).toLocaleDateString()}`
              : " · no due date"}
          </p>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Loading…</p>
      )}
      <Button asChild size="sm" variant="outline">
        <Link href="/instructor/assignments">
          <ExternalLink className="mr-1.5 size-3.5" />
          Manage assignments
        </Link>
      </Button>
    </div>
  );
}
