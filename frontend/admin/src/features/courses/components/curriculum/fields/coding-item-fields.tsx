"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Check, ExternalLink, Pencil, Search, Unlink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useProblems } from "@/features/coding/hooks/use-coding";
import type { ProblemKind } from "@/features/coding/types";
import type { ItemFieldsProps } from "./shared";

const KIND_LABELS: Record<ProblemKind, string> = {
  ALGORITHMIC: "Algorithmic",
  FRONTEND: "Frontend",
};

export function CodingItemFields({ lesson, editable, commit }: ItemFieldsProps) {
  const [search, setSearch] = useState("");
  const [picking, setPicking] = useState(false);
  const { data: problems = [], isLoading } = useProblems();

  useEffect(() => {
    if (lesson.problemId) setPicking(false);
  }, [lesson.problemId]);

  const linked = problems.find((p) => p.problemId === lesson.problemId);

  const publishable = problems
    .filter((p) => p.status === "PUBLISHED")
    .filter((p) =>
      p.title.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .slice(0, 25);

  const showPicker = !lesson.problemId || picking;

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">Coding problem</p>

      {!lesson.problemId && (
        <p role="alert" className="flex items-center gap-1 text-xs text-destructive">
          <AlertCircle className="size-3 shrink-0" />
          No problem linked — this item will show as incomplete.
        </p>
      )}

      {lesson.problemId &&
        (linked ? (
          <div className="space-y-1.5 rounded-lg border border-border p-2.5">
            <div className="flex items-center gap-2">
              <Check className="size-3.5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate text-xs font-medium">
                {linked.title}
              </span>
            </div>
            <div className="flex items-center gap-1.5 pl-5">
              <Badge variant="outline" className="text-[10px]">
                {KIND_LABELS[linked.kind]}
              </Badge>
              <Badge variant="secondary" className="text-[10px]">
                {linked.status}
              </Badge>
            </div>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {isLoading ? "Loading…" : "Problem not found in the bank."}
          </p>
        ))}

      {editable && lesson.problemId && !picking && (
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={() => setPicking(true)}
          >
            <Pencil className="size-3" />
            Change
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 gap-1.5 text-xs text-destructive hover:text-destructive"
            onClick={() => commit({ problemId: null })}
          >
            <Unlink className="size-3" />
            Unlink
          </Button>
        </div>
      )}

      {editable && showPicker && (
        <>
          {picking && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setPicking(false)}
            >
              Cancel
            </Button>
          )}

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              placeholder="Search the problem bank…"
              className="h-9 pl-8"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="max-h-56 space-y-1 overflow-y-auto">
            {isLoading ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                Loading…
              </p>
            ) : publishable.length === 0 ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                No published problems match. Only published problems can be
                attached.
              </p>
            ) : (
              publishable.map((problem) => (
                <button
                  key={problem.problemId}
                  type="button"
                  onClick={() => commit({ problemId: problem.problemId })}
                  className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {problem.title}
                  </span>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {KIND_LABELS[problem.kind]}
                  </Badge>
                  {problem.problemId === lesson.problemId && (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  )}
                </button>
              ))
            )}
          </div>

          <Button asChild variant="outline" className="h-9">
            <Link href="/admin/coding/new" target="_blank" rel="noreferrer">
              <ExternalLink />
              Create a new problem
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            New problems go into the shared bank for other courses too.
          </p>
        </>
      )}
    </div>
  );
}
