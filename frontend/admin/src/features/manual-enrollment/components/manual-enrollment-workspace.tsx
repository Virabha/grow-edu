"use client";

import * as React from "react";
import { BookOpen, X } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useDebounce } from "@/hooks/use-debounce";
import { formatMoney } from "@/lib/format";
import { useAuthStore } from "@/lib/store/auth-store";
import { cn } from "@/lib/utils";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";

import { BatchInvitationsPanel } from "./batch-invitations-panel";
import { BatchPicker } from "./batch-picker";
import { EnrolExistingPanel } from "./enrol-existing-panel";
import { InviteByEmailPanel } from "./invite-by-email-panel";

type Mode = "existing" | "invite";

export function ManualEnrollmentWorkspace() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const token = useAuthStore((s) => s.token);
  const [batchSearch, setBatchSearch] = React.useState("");
  const debouncedBatchSearch = useDebounce(batchSearch, 300);
  const [chosenBatch, setChosenBatch] = React.useState<Batch | null>(null);
  const [mode, setMode] = React.useState<Mode>("existing");

  const batchesQuery = useBatches({
    search: debouncedBatchSearch || undefined,
    limit: 12,
    page: 1,
  });

  const batches = batchesQuery.data?.data ?? [];
  const batchId = chosenBatch?.batchId ?? null;
  const visibleBatches = React.useMemo(() => {
    if (!chosenBatch) return batches;
    if (batches.some((b) => b.batchId === chosenBatch.batchId)) return batches;
    return [chosenBatch, ...batches];
  }, [batches, chosenBatch]);

  const batchesLoading =
    !isHydrated ||
    (Boolean(token) && (batchesQuery.isLoading || !batchesQuery.isFetched));

  return (
    <div className="space-y-3">
      {chosenBatch ? (
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-background/95 px-3 py-2 shadow-sm backdrop-blur">
          <p className="min-w-0 truncate text-sm">
            <span className="text-muted-foreground">Selected batch · </span>
            <span className="font-medium">{chosenBatch.title}</span>
          </p>
          <button
            type="button"
            className="shrink-0 text-xs font-medium text-primary hover:underline"
            onClick={() => setChosenBatch(null)}
          >
            Clear
          </button>
        </div>
      ) : null}
    <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <BatchPicker
          search={batchSearch}
          onSearch={setBatchSearch}
          loading={batchesLoading}
          batches={visibleBatches}
          selectedId={batchId}
          onSelect={(id) => {
            setChosenBatch(visibleBatches.find((b) => b.batchId === id) ?? null);
          }}
        />

        <BatchInvitationsPanel batchId={batchId} />
      </div>

      <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                2
              </span>
              Add learners
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <SummaryRow
              icon={<BookOpen className="size-3.5" />}
              label="Batch"
              empty={!chosenBatch}
              onClear={chosenBatch ? () => setChosenBatch(null) : undefined}
            >
              {chosenBatch ? (
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {chosenBatch.title}
                  </p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {chosenBatch.status}
                    {" · "}
                    {formatMoney(Number(chosenBatch.price ?? 0))}
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Not chosen yet</p>
              )}
            </SummaryRow>

            <Tabs value={mode} onValueChange={(next) => setMode(next as Mode)}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="existing" className="text-xs">
                  Enrol existing users
                </TabsTrigger>
                <TabsTrigger value="invite" className="text-xs">
                  Invite by email
                </TabsTrigger>
              </TabsList>
              <TabsContent value="existing" className="mt-3">
                {isHydrated && <EnrolExistingPanel batchId={batchId} />}
              </TabsContent>
              <TabsContent value="invite" className="mt-3">
                <InviteByEmailPanel batchId={batchId} />
              </TabsContent>
            </Tabs>

            <p className="rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-[11px] leading-relaxed text-muted-foreground">
              Both paths grant access as an admin grant with no payment record.
              Invited learners join as Learners.
            </p>
          </CardContent>
        </Card>
      </aside>
    </div>
    </div>
  );
}

function SummaryRow({
  icon,
  label,
  empty,
  onClear,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  empty: boolean;
  onClear?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border px-3 py-2.5",
        empty ? "border-dashed border-border" : "border-border bg-card",
      )}
    >
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {icon}
          {label}
        </p>
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label={`Clear ${label.toLowerCase()}`}
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}
