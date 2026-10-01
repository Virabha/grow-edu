"use client";

import Link from "next/link";
import { useState } from "react";
import { PageLayout } from "@/components/layout/page-layout";
import { PageFilters } from "@/components/layout/page-filters";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Code2, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { useProblems } from "@/features/coding/hooks/use-coding";
import type { ProblemKind, ProblemStatus } from "@/features/coding/types";

const STATUS_TONE: Record<ProblemStatus, string> = {
  DRAFT: "bg-zinc-500",
  VALIDATED: "bg-amber-500",
  PUBLISHED: "bg-emerald-600",
};

const DIFFICULTY_LABEL: Record<number, string> = {
  1: "1",
  2: "2",
  3: "3",
  4: "4",
  5: "5",
  6: "6",
  7: "7",
  8: "8",
  9: "9",
  10: "10",
};

function difficultyColor(d: number): string {
  if (d <= 3) return "text-emerald-600";
  if (d <= 6) return "text-amber-600";
  return "text-red-600";
}

type KindFilter = ProblemKind | "ALL";
type StatusFilter = ProblemStatus | "ALL";

export function ProblemsListView({ basePath }: { basePath: string }) {
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const { data: problems, isLoading } = useProblems();

  const filtered = (problems ?? []).filter((p) => {
    const matchSearch =
      search === "" ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase());
    const matchKind = kindFilter === "ALL" || p.kind === kindFilter;
    const matchStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchSearch && matchKind && matchStatus;
  });

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Coding problems"
      description="Frontend and algorithmic problems for assignments and practice."
      actions={
        <Button size="sm" asChild className="gap-1.5">
          <Link href={`${basePath}/new`}>
            <Plus className="size-3.5" />
            New problem
          </Link>
        </Button>
      }
      filters={
        <PageFilters
          search={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search title, slug…"
        >
          <Select
            value={kindFilter}
            onValueChange={(v) => setKindFilter(v as KindFilter)}
          >
            <SelectTrigger className="w-full text-xs sm:w-[140px]">
              <SelectValue placeholder="Kind" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All kinds</SelectItem>
              <SelectItem value="FRONTEND">Frontend</SelectItem>
              <SelectItem value="ALGORITHMIC">Algorithmic</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={statusFilter}
            onValueChange={(v) => setStatusFilter(v as StatusFilter)}
          >
            <SelectTrigger className="w-full text-xs sm:w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="VALIDATED">Validated</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
            </SelectContent>
          </Select>
        </PageFilters>
      }
    >
      <DataTable
        data={filtered}
        columns={[
          {
            key: "title",
            header: "Title",
            cell: (p) => (
              <>
                <Link
                  href={`${basePath}/${p.problemId}/edit`}
                  className="font-medium hover:underline"
                >
                  {p.title}
                </Link>
                <p className="text-xs text-muted-foreground">{p.slug}</p>
              </>
            ),
          },
          {
            key: "kind",
            header: "Kind",
            hideBelow: "sm",
            cell: (p) => (
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                <Code2 className="size-3" />
                {p.kind === "FRONTEND" ? "Frontend" : "Algorithmic"}
              </span>
            ),
          },
          {
            key: "difficulty",
            header: "Difficulty",
            hideBelow: "md",
            cell: (p) =>
              p.difficulty !== null ? (
                <span
                  className={`text-sm font-semibold ${difficultyColor(p.difficulty)}`}
                >
                  {DIFFICULTY_LABEL[p.difficulty] ?? String(p.difficulty)}
                </span>
              ) : (
                <span className="text-muted-foreground">—</span>
              ),
          },
          {
            key: "status",
            header: "Status",
            cell: (p) => (
              <Badge className={STATUS_TONE[p.status]}>{p.status}</Badge>
            ),
          },
        ]}
        rowKey={(p) => p.problemId}
        isLoading={isLoading}
        empty={{
          title: "No coding problems yet",
          description:
            "Create your first problem to start building your coding library.",
          icon: <Code2 className="h-12 w-12" />,
        }}
        rowActions={(p) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`${basePath}/${p.problemId}/edit`}>
                  <Pencil className="h-4 w-4 mr-2" />
                  Edit
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />
    </PageLayout>
  );
}
