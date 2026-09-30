"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { Mail } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useDebounce } from "@/hooks/use-debounce";
import { getApiError } from "@/lib/api/errors";
import { usersApi } from "@/features/users/api/users.api";

import {
  MAX_PREVIEW_LOOKUPS,
  parseEmailList,
  validEmailsIn,
} from "../email-list";
import { useInviteByEmail } from "../hooks/use-manual-enrollment";
import type { SubmissionRow } from "../types";
import { ResultRows } from "./result-rows";

const LABEL_CLS = "text-xs font-medium text-muted-foreground";

export function InviteByEmailPanel({ batchId }: { batchId: string | null }) {
  const [raw, setRaw] = React.useState("");
  const [rows, setRows] = React.useState<SubmissionRow[]>([]);
  const invite = useInviteByEmail(batchId);

  const parsed = React.useMemo(() => parseEmailList(raw), [raw]);
  const valid = React.useMemo(() => validEmailsIn(parsed), [parsed]);
  const invalidCount = parsed.length - valid.length;

  const lookupTargets = valid.slice(0, MAX_PREVIEW_LOOKUPS);
  const debouncedTargets = useDebounce(lookupTargets.join(","), 400);

  const existing = useQuery({
    queryKey: ["manual-enrollment", "email-lookup", debouncedTargets],
    queryFn: async () => {
      const emails = debouncedTargets ? debouncedTargets.split(",") : [];
      const found = new Set<string>();
      await Promise.all(
        emails.map(async (email) => {
          const res = await usersApi.getAll({ search: email, limit: 5, page: 1 });
          if (res.data.some((u) => u.email.toLowerCase() === email)) {
            found.add(email);
          }
        }),
      );
      return found;
    },
    enabled: debouncedTargets.length > 0,
  });

  const knownAccounts = existing.data ?? new Set<string>();

  const blocker = !batchId
    ? "Choose a batch first."
    : parsed.length === 0
      ? "Add at least one email address."
      : valid.length === 0
        ? "None of these addresses is a valid email."
        : null;

  function submit() {
    if (!batchId || valid.length === 0) return;
    invite.mutate(valid, {
      onSuccess: (res) => {
        setRows(
          res.results.map((result, index) => ({
            key: `${result.email}-${index}`,
            email: result.email,
            status: result.status,
            label: result.email,
          })),
        );
        setRaw("");
        const { invited, already_enrolled: enrolled } = res.summary;
        toast.success(
          `${invited} invited · ${enrolled} enrolled directly`,
        );
      },
      onError: (err) =>
        toast.error(getApiError(err, "Could not send invitations").message),
    });
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label className={LABEL_CLS} htmlFor="invite-emails">
          Email addresses
        </Label>
        <Textarea
          id="invite-emails"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder={"asha@example.com\nrahul@example.com"}
          rows={4}
          disabled={!batchId}
          className="text-sm"
        />
        <p className="text-[11px] text-muted-foreground">
          One per line, or separated by commas. Addresses are trimmed and
          lower-cased. Anyone without an account gets an email with a link to set
          a password; anyone who already has one is enrolled straight away.
        </p>
      </div>

      {parsed.length > 0 && (
        <div className="rounded-lg border border-border">
          <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {parsed.length === 1
                ? "1 address"
                : `${parsed.length} addresses`}
            </p>
            {invalidCount > 0 && (
              <p className="text-[11px] font-medium text-destructive">
                {invalidCount} will be skipped
              </p>
            )}
          </div>
          <ul className="max-h-48 divide-y divide-border overflow-y-auto">
            {parsed.map((entry) => (
              <li
                key={entry.email}
                className="flex items-center justify-between gap-3 px-3 py-1.5"
              >
                <span className="truncate text-sm">{entry.email}</span>
                {!entry.valid ? (
                  <Badge variant="destructive" className="shrink-0">
                    Invalid
                  </Badge>
                ) : knownAccounts.has(entry.email) ? (
                  <Badge variant="secondary" className="shrink-0">
                    Existing user
                  </Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0">
                    New invite
                  </Badge>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-1.5">
        <Button
          className="w-full"
          disabled={Boolean(blocker) || invite.isLoading}
          onClick={submit}
          aria-describedby={blocker ? "invite-blocker" : undefined}
        >
          <Mail className="mr-1.5 size-4" />
          {invite.isLoading
            ? "Sending…"
            : valid.length > 1
              ? `Invite ${valid.length} people`
              : "Send invite"}
        </Button>
        {blocker && (
          <p id="invite-blocker" className="text-[11px] text-muted-foreground">
            {blocker}
          </p>
        )}
      </div>

      <ResultRows
        title="Result per address"
        rows={rows}
        onDismiss={() => setRows([])}
      />
    </div>
  );
}
