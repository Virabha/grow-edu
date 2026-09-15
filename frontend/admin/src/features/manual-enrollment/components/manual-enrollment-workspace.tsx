"use client";

import * as React from "react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { BookOpen, ChevronsUpDown, UserPlus, Users, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  AsyncMultiSelect,
  type AsyncMultiSelectOption,
} from "@/components/ui/async-multi-select";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiError } from "@/lib/api/errors";
import { formatMoney } from "@/lib/format";
import { useAuthStore } from "@/lib/store/auth-store";
import { cn } from "@/lib/utils";
import { batchesApi } from "@/features/batches/api/batches.api";
import { useBatches } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import { usersApi } from "@/features/users/api/users.api";
import { BatchPicker } from "./batch-picker";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LABEL_CLS = "text-xs font-medium text-muted-foreground";

interface SelectedLearner extends AsyncMultiSelectOption {
  userId?: string;
  email?: string;
}

export function ManualEnrollmentWorkspace() {
  const queryClient = useQueryClient();
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const token = useAuthStore((s) => s.token);
  const [batchSearch, setBatchSearch] = React.useState("");
  const debouncedBatchSearch = useDebounce(batchSearch, 300);
  const [chosenBatch, setChosenBatch] = React.useState<Batch | null>(null);
  const [learners, setLearners] = React.useState<SelectedLearner[]>([]);
  const [formError, setFormError] = React.useState<string | null>(null);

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

  // Keep SSR + first client paint identical until auth is ready, then until
  // the authenticated batches query has settled (avoids EmptyState ↔ list mismatch).
  const batchesLoading =
    !isHydrated ||
    (Boolean(token) &&
      (batchesQuery.isLoading || !batchesQuery.isFetched));

  const loadLearners = React.useCallback(
    async (query: string): Promise<AsyncMultiSelectOption[]> => {
      const res = await usersApi.getAll({
        search: query || undefined,
        role: "LEARNER",
        limit: 20,
        page: 1,
      });
      return res.data.map((user) => {
        const name =
          [user.firstName, user.lastName].filter(Boolean).join(" ") ||
          user.email;
        const opt: SelectedLearner = {
          value: `user:${user.id}`,
          label: name,
          secondary: user.email,
          userId: user.id,
        };
        return opt;
      });
    },
    [],
  );

  const allowAdHoc = React.useCallback(
    (q: string): AsyncMultiSelectOption | null => {
      if (!EMAIL_RE.test(q)) return null;
      const opt: SelectedLearner = {
        value: `email:${q.toLowerCase()}`,
        label: q,
        secondary: "Invite by email",
        email: q.toLowerCase(),
      };
      return opt;
    },
    [],
  );

  const enrol = useMutation({
    mutationFn: ({
      bId,
      userIds,
      emails,
    }: {
      bId: string;
      userIds?: string[];
      emails?: string[];
    }) => batchesApi.addEnrollments(bId, { userIds, emails }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["batches"] });
      toast.success(
        `${res.enrolled} enrolled · ${res.alreadyEnrolled} already in${
          res.notFoundEmails.length > 0
            ? ` · ${res.notFoundEmails.length} not found`
            : ""
        }`,
      );
      if (res.notFoundEmails.length > 0) {
        toast.warning(
          `Not found: ${res.notFoundEmails.slice(0, 5).join(", ")}${
            res.notFoundEmails.length > 5 ? "…" : ""
          }`,
        );
      }
      setLearners([]);
      setFormError(null);
    },
    onError: (err) =>
      toast.error(getApiError(err, "Could not enrol").message),
  });

  const ready =
    Boolean(batchId) && learners.length > 0 && !enrol.isLoading;

  function handleEnrol() {
    setFormError(null);
    if (!batchId) {
      setFormError("Choose a batch first");
      return;
    }
    if (learners.length === 0) {
      setFormError("Add at least one learner");
      return;
    }
    const userIds = learners
      .map((s) => s.userId)
      .filter((id): id is string => Boolean(id));
    const emails = learners
      .map((s) => s.email)
      .filter((email): email is string => Boolean(email));
    enrol.mutate({
      bId: batchId,
      userIds: userIds.length > 0 ? userIds : undefined,
      emails: emails.length > 0 ? emails : undefined,
    });
  }

  function clearAll() {
    setChosenBatch(null);
    setLearners([]);
    setFormError(null);
    setBatchSearch("");
  }

  return (
    <div className="grid gap-4 [&>*]:min-w-0 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-4">
        <BatchPicker
          search={batchSearch}
          onSearch={setBatchSearch}
          loading={batchesLoading}
          batches={visibleBatches}
          selectedId={batchId}
          onSelect={(id) => {
            const next =
              visibleBatches.find((b) => b.batchId === id) ?? null;
            setChosenBatch(next);
            setFormError(null);
          }}
        />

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
            <div className="space-y-1.5">
              <Label className={LABEL_CLS}>
                {learners.length <= 1
                  ? "Learner"
                  : `Learners (${learners.length})`}
              </Label>
              {isHydrated ? (
                <AsyncMultiSelect
                  value={learners}
                  onChange={(next) => {
                    setLearners(next as SelectedLearner[]);
                    setFormError(null);
                  }}
                  loadOptions={loadLearners}
                  allowAdHoc={allowAdHoc}
                  placeholder={
                    learners.length === 0
                      ? "Add a learner…"
                      : "Add another learner…"
                  }
                  searchPlaceholder="Name or email"
                  emptyMessage="No learners match — type a full email to invite"
                  className={
                    !batchId ? "pointer-events-none opacity-50" : undefined
                  }
                />
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  disabled
                  className="w-full justify-between px-3 font-normal opacity-50"
                >
                  <span className="truncate text-muted-foreground">
                    Add a learner…
                  </span>
                  <ChevronsUpDown className="ml-2 size-3.5 shrink-0 opacity-50" />
                </Button>
              )}
              {!batchId ? (
                <p className="text-[11px] text-muted-foreground">
                  Choose a batch first, then add one learner or several.
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Start with one learner. Keep adding for scholarships, corporate
                  seats, or support fixes. Email invites enrol after signup.
                </p>
              )}
              {formError && (
                <p className="text-xs font-medium text-destructive">
                  {formError}
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <aside className="space-y-4 xl:sticky xl:top-4 xl:self-start">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                3
              </span>
              Confirm grant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <SummaryRow
              icon={<BookOpen className="size-3.5" />}
              label="Batch"
              empty={!chosenBatch}
              onClear={
                chosenBatch
                  ? () => {
                      setChosenBatch(null);
                      setFormError(null);
                    }
                  : undefined
              }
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

            <SummaryRow
              icon={<Users className="size-3.5" />}
              label="Learners"
              empty={learners.length === 0}
              onClear={
                learners.length > 0
                  ? () => {
                      setLearners([]);
                      setFormError(null);
                    }
                  : undefined
              }
            >
              {learners.length === 0 ? (
                <p className="text-sm text-muted-foreground">None added yet</p>
              ) : (
                <ul className="max-h-40 space-y-1.5 overflow-y-auto">
                  {learners.map((learner) => (
                    <li key={learner.value} className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {learner.label}
                      </p>
                      {learner.secondary && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {learner.secondary}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </SummaryRow>

            <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Learners get immediate access. No payment record is created —
                the enrolment is marked as an admin grant.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                className="w-full"
                disabled={!ready}
                onClick={handleEnrol}
              >
                <UserPlus className="mr-1.5 size-4" />
                {enrol.isLoading
                  ? "Enrolling…"
                  : learners.length > 1
                    ? `Enrol ${learners.length} learners`
                    : "Enrol now"}
              </Button>
              {(batchId || learners.length > 0) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-muted-foreground"
                  onClick={clearAll}
                  disabled={enrol.isLoading}
                >
                  Clear selection
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </aside>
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
