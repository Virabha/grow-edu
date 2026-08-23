"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GraduationCap, Search, UserPlus } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api/client";
import { useResourceList, type ResourceRow } from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function ManualEnrollmentPage() {
  const queryClient = useQueryClient();
  const [learnerSearch, setLearnerSearch] = React.useState("");
  const [batchSearch, setBatchSearch] = React.useState("");
  const [learnerId, setLearnerId] = React.useState<string | null>(null);
  const [batchId, setBatchId] = React.useState<string | null>(null);

  const learners = useResourceList("users", {
    role: "LEARNER",
    search: learnerSearch || undefined,
    limit: 8,
  });
  const batches = useResourceList("batches", {
    search: batchSearch || undefined,
    limit: 8,
  });

  const enrol = useMutation({
    mutationFn: ({ userId, bId }: { userId: string; bId: string }) =>
      apiClient
        .post(`/batches/${bId}/enrollments`, { userIds: [userId] })
        .then((r) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      toast.success("Learner enrolled");
      setLearnerId(null);
      setBatchId(null);
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not enrol").message),
  });

  const chosenLearner = (learners.data?.data ?? []).find(
    (u) => u.id === learnerId,
  );
  const chosenBatch = (batches.data?.data ?? []).find(
    (b) => b.batchId === batchId,
  );
  const ready = !!learnerId && !!batchId;

  return (
    <PageLayout
      subtitle="Enrolments"
      header="Manual enrolment"
      description="Give a learner access to a batch without a purchase — for corporate seats, scholarships or support fixes."
    >
      <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[1fr_1fr_360px]">
        <Picker
          title="1 · Choose a learner"
          search={learnerSearch}
          onSearch={setLearnerSearch}
          placeholder="Search by name or email…"
          loading={learners.isLoading}
          rows={learners.data?.data ?? []}
          idKey="id"
          selectedId={learnerId}
          onSelect={setLearnerId}
          primary={(row) =>
            `${String(row.firstName ?? "")} ${String(row.lastName ?? "")}`.trim()
          }
          secondary={(row) => String(row.email ?? "")}
          emptyTitle="No learners found"
        />

        <Picker
          title="2 · Choose a batch"
          search={batchSearch}
          onSearch={setBatchSearch}
          placeholder="Search batches…"
          loading={batches.isLoading}
          rows={batches.data?.data ?? []}
          idKey="batchId"
          selectedId={batchId}
          onSelect={setBatchId}
          primary={(row) => String(row.title ?? "")}
          secondary={(row) =>
            `${String(row.status ?? "")} · ${formatMoney(Number(row.price ?? 0))}`
          }
          emptyTitle="No batches found"
        />

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">3 · Confirm</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Summary label="Learner" value={
                chosenLearner
                  ? `${String(chosenLearner.firstName)} ${String(chosenLearner.lastName)}`
                  : "Not chosen yet"
              } muted={!chosenLearner} />
              <Summary label="Batch" value={
                chosenBatch ? String(chosenBatch.title) : "Not chosen yet"
              } muted={!chosenBatch} />

              <p className="text-xs text-muted-foreground">
                The learner gets immediate access. No payment record is created and
                the enrolment is marked as an admin grant.
              </p>

              <Button
                className="w-full"
                disabled={!ready || enrol.isPending}
                onClick={() =>
                  learnerId &&
                  batchId &&
                  enrol.mutate({ userId: learnerId, bId: batchId })
                }
              >
                <UserPlus className="mr-1.5 h-4 w-4" />
                {enrol.isPending ? "Enrolling…" : "Enrol now"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageLayout>
  );
}

function Summary({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </p>
      <p className={cn("text-sm", muted ? "text-muted-foreground" : "font-medium")}>
        {value}
      </p>
    </div>
  );
}

function Picker({
  title,
  search,
  onSearch,
  placeholder,
  loading,
  rows,
  idKey,
  selectedId,
  onSelect,
  primary,
  secondary,
  emptyTitle,
}: {
  title: string;
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  loading: boolean;
  rows: ResourceRow[];
  idKey: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  primary: (row: ResourceRow) => string;
  secondary: (row: ResourceRow) => string;
  emptyTitle: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={placeholder}
            className="h-9 pl-8 text-sm"
            aria-label={placeholder}
          />
        </div>

        {loading ? (
          <div className="space-y-1.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-md" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title={emptyTitle}
            description="Try a different search term."
            className="py-6"
          />
        ) : (
          <ul
            role="listbox"
            aria-label={title}
            className="max-h-[320px] space-y-1 overflow-y-auto"
          >
            {rows.map((row) => {
              const id = String(row[idKey]);
              const selected = selectedId === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => onSelect(id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-md border px-2.5 py-2 text-left transition-colors",
                      selected
                        ? "border-primary bg-primary/5"
                        : "border-transparent hover:bg-accent/50",
                    )}
                  >
                    <GraduationCap
                      className={cn(
                        "h-4 w-4 shrink-0",
                        selected ? "text-primary" : "text-muted-foreground/50",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        {primary(row)}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {secondary(row)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
