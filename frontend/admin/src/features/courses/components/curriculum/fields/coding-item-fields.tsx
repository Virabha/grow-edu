"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, ExternalLink, Search } from "lucide-react";
import { apiClient } from "@/lib/api/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ItemFieldsProps } from "./shared";

interface ProblemSummary {
  problemId: string;
  title: string;
  slug: string;
  difficulty: number | null;
  status: string;
}

export function CodingItemFields({
  lesson,
  editable,
  commit,
}: ItemFieldsProps) {
  const [problems, setProblems] = useState<ProblemSummary[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<ProblemSummary[]>("/coding/problems")
      .then((response) => {
        if (!cancelled) setProblems(response.data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const publishable = useMemo(
    () =>
      problems
        .filter((problem) => problem.status === "PUBLISHED")
        .filter((problem) =>
          problem.title.toLowerCase().includes(search.trim().toLowerCase()),
        )
        .slice(0, 25),
    [problems, search],
  );

  const attached = problems.find(
    (problem) => problem.problemId === lesson.problemId,
  );

  return (
    <div className="space-y-3">
      <p className="text-xs font-medium">Coding problem</p>

      {attached && (
        <div className="flex items-center gap-2 rounded-lg border border-border p-2.5">
          <Check className="size-3.5 shrink-0 text-emerald-600" />
          <span className="min-w-0 flex-1 truncate text-xs font-medium">
            {attached.title}
          </span>
          <Badge variant="outline" className="text-[10px]">
            Difficulty {attached.difficulty ?? "—"}
          </Badge>
        </div>
      )}

      {editable && (
        <>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              placeholder="Search the problem bank…"
              className="pl-8"
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="max-h-56 space-y-1 overflow-y-auto">
            {publishable.length === 0 ? (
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
                  {problem.problemId === lesson.problemId && (
                    <Check className="size-3.5 shrink-0 text-emerald-600" />
                  )}
                </button>
              ))
            )}
          </div>

          <Button asChild size="sm" variant="outline">
            <Link href="/admin/coding/new" target="_blank" rel="noreferrer">
              <ExternalLink className="mr-1.5 size-3.5" />
              Create a new problem
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">
            A problem you create goes into the shared bank, so other courses can
            use it too.
          </p>
        </>
      )}
    </div>
  );
}
