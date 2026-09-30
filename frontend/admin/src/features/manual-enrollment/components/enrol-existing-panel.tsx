"use client";

import * as React from "react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  AsyncMultiSelect,
  type AsyncMultiSelectOption,
} from "@/components/ui/async-multi-select";
import { getApiError } from "@/lib/api/errors";
import { usersApi } from "@/features/users/api/users.api";

import { useEnrolExistingUsers } from "../hooks/use-manual-enrollment";
import type { SubmissionRow } from "../types";
import { ResultRows } from "./result-rows";

const LABEL_CLS = "text-xs font-medium text-muted-foreground";

interface ChosenUser extends AsyncMultiSelectOption {
  userId: string;
  email: string;
}

export function EnrolExistingPanel({ batchId }: { batchId: string | null }) {
  const [chosen, setChosen] = React.useState<ChosenUser[]>([]);
  const [rows, setRows] = React.useState<SubmissionRow[]>([]);
  const enrol = useEnrolExistingUsers(batchId);

  const loadUsers = React.useCallback(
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
        const option: ChosenUser = {
          value: `user:${user.id}`,
          label: name,
          secondary: user.email,
          userId: user.id,
          email: user.email,
        };
        return option;
      });
    },
    [],
  );

  const blocker = !batchId
    ? "Choose a batch first."
    : chosen.length === 0
      ? "Pick at least one existing learner."
      : null;

  function submit() {
    if (!batchId || chosen.length === 0) return;
    const byUserId = new Map(chosen.map((c) => [c.userId, c]));
    enrol.mutate(
      chosen.map((c) => c.userId),
      {
        onSuccess: (res) => {
          setRows(
            res.results.map((result, index) => {
              const match = result.userId
                ? byUserId.get(result.userId)
                : undefined;
              return {
                key: `${result.userId ?? result.email ?? "row"}-${index}`,
                email: match?.email ?? result.email ?? "",
                status: result.status,
                label: match
                  ? `${match.label} · ${match.email}`
                  : (result.email ?? result.userId ?? "Unknown"),
              };
            }),
          );
          setChosen([]);
          const added = res.summary.enrolled;
          toast.success(
            added === 1 ? "1 learner enrolled" : `${added} learners enrolled`,
          );
        },
        onError: (err) =>
          toast.error(getApiError(err, "Could not enrol").message),
      },
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className={LABEL_CLS} htmlFor="enrol-existing-picker">
          {chosen.length <= 1 ? "Learner" : `Learners (${chosen.length})`}
        </Label>
        <div id="enrol-existing-picker">
          <AsyncMultiSelect
            value={chosen}
            onChange={(next) => setChosen(next as ChosenUser[])}
            loadOptions={loadUsers}
            placeholder={
              chosen.length === 0 ? "Search learners…" : "Add another learner…"
            }
            searchPlaceholder="Name or email"
            emptyMessage="No account matches. Switch to Invite by email to create one."
            className={!batchId ? "pointer-events-none opacity-50" : undefined}
          />
        </div>
        <p className="text-[11px] text-muted-foreground">
          These learners already have accounts. They get access immediately, as
          an admin grant with no payment record.
        </p>
      </div>

      <div className="space-y-1.5">
        <Button
          className="w-full"
          disabled={Boolean(blocker) || enrol.isLoading}
          onClick={submit}
          aria-describedby={blocker ? "enrol-existing-blocker" : undefined}
        >
          <UserPlus className="mr-1.5 size-4" />
          {enrol.isLoading
            ? "Enrolling…"
            : chosen.length > 1
              ? `Enrol ${chosen.length} learners`
              : "Enrol now"}
        </Button>
        {blocker && (
          <p
            id="enrol-existing-blocker"
            className="text-[11px] text-muted-foreground"
          >
            {blocker}
          </p>
        )}
      </div>

      <ResultRows
        title="Result per learner"
        rows={rows}
        onDismiss={() => setRows([])}
      />
    </div>
  );
}
