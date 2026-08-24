"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  Pencil,
  Search,
  Terminal,
  Unlink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { useProblems, useProblem } from "@/features/coding/hooks/use-coding";
import { CreateProblemForm } from "@/features/coding/components/create-problem-form";
import type { ProblemKind } from "@/features/coding/types";
import { RichEditor } from "../../rich-editor/rich-editor";
import type { ItemFieldsProps } from "./shared";

const KIND_LABELS: Record<ProblemKind, string> = {
  ALGORITHMIC: "Algorithmic",
  FRONTEND: "Frontend",
};

const DIFFICULTY_BANDS = [
  { label: "Any difficulty", value: "any" },
  { label: "Easy (1–4)", value: "easy" },
  { label: "Medium (5–7)", value: "medium" },
  { label: "Hard (8–10)", value: "hard" },
] as const;

type DifficultyBand = (typeof DIFFICULTY_BANDS)[number]["value"];

function matchesDifficulty(
  difficulty: number | null,
  band: DifficultyBand,
): boolean {
  if (band === "any") return true;
  if (difficulty === null) return false;
  if (band === "easy") return difficulty >= 1 && difficulty <= 4;
  if (band === "medium") return difficulty >= 5 && difficulty <= 7;
  return difficulty >= 8 && difficulty <= 10;
}

export function CodingItemFields({ lesson, editable, commit }: ItemFieldsProps) {
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<ProblemKind | "any">("any");
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyBand>("any");
  const [picking, setPicking] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const { data: problems = [], isLoading } = useProblems();
  const { data: problemDetail } = useProblem(lesson.problemId ?? null);

  useEffect(() => {
    if (lesson.problemId) setPicking(false);
  }, [lesson.problemId]);

  const linked = problems.find((p) => p.problemId === lesson.problemId);

  const publishable = problems
    .filter((p) => p.status === "PUBLISHED")
    .filter((p) =>
      p.title.toLowerCase().includes(search.trim().toLowerCase()),
    )
    .filter((p) => (kindFilter === "any" ? true : p.kind === kindFilter))
    .filter((p) => matchesDifficulty(p.difficulty, difficultyFilter))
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
              {linked.difficulty !== null && (
                <Badge variant="outline" className="text-[10px]">
                  {linked.difficulty}/10
                </Badge>
              )}
            </div>
            {problemDetail?.statementRich && (
              <div className="mt-2 pl-5">
                <p className="mb-1 text-[10px] font-medium text-muted-foreground">
                  Statement preview
                </p>
                <RichEditor
                  value={problemDetail.statementRich}
                  disabled={true}
                  onChange={() => undefined}
                  maxHeightClassName="max-h-48"
                />
              </div>
            )}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {isLoading ? "Loading…" : "Problem not found in the bank."}
          </p>
        ))}

      {!editable && problemDetail && (
        <>
          {problemDetail.cases.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5">
                <Terminal className="size-3.5 shrink-0 text-muted-foreground" />
                <p className="text-xs font-medium text-muted-foreground">
                  Test cases (read-only)
                </p>
              </div>
              {problemDetail.cases.map((tc, i) => (
                <div
                  key={i}
                  className="space-y-1 rounded-md border border-border bg-muted/40 p-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      Case {i + 1}
                    </span>
                    <Badge variant="outline" className="text-[10px]">
                      {tc.visibility}
                    </Badge>
                  </div>
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Input
                  </p>
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[10px]">
                    {tc.input}
                  </pre>
                  <Separator />
                  <p className="font-mono text-[10px] text-muted-foreground">
                    Expected output
                  </p>
                  <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[10px]">
                    {tc.expectedOutput}
                  </pre>
                  {tc.explanation && (
                    <p className="text-[10px] text-muted-foreground">
                      {tc.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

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

          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                placeholder="Search the problem bank…"
                className="h-9 pl-8"
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select
              value={kindFilter}
              onValueChange={(v) => setKindFilter(v as ProblemKind | "any")}
            >
              <SelectTrigger className="h-9 w-[130px] shrink-0">
                <SelectValue placeholder="Kind" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">Any kind</SelectItem>
                <SelectItem value="ALGORITHMIC">Algorithmic</SelectItem>
                <SelectItem value="FRONTEND">Frontend</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={difficultyFilter}
              onValueChange={(v) => setDifficultyFilter(v as DifficultyBand)}
            >
              <SelectTrigger className="h-9 w-[150px] shrink-0">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                {DIFFICULTY_BANDS.map((b) => (
                  <SelectItem key={b.value} value={b.value}>
                    {b.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                  {problem.difficulty !== null && (
                    <Badge variant="outline" className="shrink-0 text-[10px]">
                      {problem.difficulty}/10
                    </Badge>
                  )}
                  {problem.problemId === lesson.problemId && (
                    <Check className="size-3.5 shrink-0 text-primary" />
                  )}
                </button>
              ))
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-9 w-full"
            onClick={() => setCreatingNew(true)}
          >
            Create a new problem
          </Button>
          <p className="text-xs text-muted-foreground">
            New problems go into the shared bank for other courses too.
          </p>
        </>
      )}

      <Sheet open={creatingNew} onOpenChange={setCreatingNew}>
        <SheetContent
          side="right"
          className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
        >
          <SheetHeader className="shrink-0 border-b border-border px-5 py-3.5">
            <SheetTitle>Create a new problem</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <CreateProblemForm
              onCreated={(problemId) => {
                commit({ problemId });
                setCreatingNew(false);
              }}
            />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
