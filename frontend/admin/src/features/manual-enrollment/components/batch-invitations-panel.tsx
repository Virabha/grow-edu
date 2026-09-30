"use client";

import * as React from "react";
import { RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getApiError } from "@/lib/api/errors";

import {
  useBatchInvitations,
  useResendInvitation,
  useRevokeInvitation,
} from "../hooks/use-manual-enrollment";
import type { Invitation, InvitationStatus } from "../types";

const STATUSES: InvitationStatus[] = [
  "PENDING",
  "ACCEPTED",
  "EXPIRED",
  "REVOKED",
];

const STATUS_VARIANT: Record<
  InvitationStatus,
  "default" | "secondary" | "destructive" | "outline"
> = {
  PENDING: "default",
  ACCEPTED: "secondary",
  EXPIRED: "outline",
  REVOKED: "destructive",
};

function formatDate(value: string | null): string {
  if (!value) return "—";
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) return "—";
  return when.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function BatchInvitationsPanel({
  batchId,
}: {
  batchId: string | null;
}) {
  const [status, setStatus] = React.useState<InvitationStatus>("PENDING");
  const [pendingRevoke, setPendingRevoke] = React.useState<Invitation | null>(
    null,
  );

  const invitations = useBatchInvitations(batchId, status);
  const resend = useResendInvitation();
  const revoke = useRevokeInvitation();

  const rows = invitations.data?.data ?? [];

  function handleResend(invitation: Invitation) {
    resend.mutate(invitation.invitationId, {
      onSuccess: () => toast.success(`Invitation re-sent to ${invitation.email}`),
      onError: (err) =>
        toast.error(getApiError(err, "Could not resend").message),
    });
  }

  function handleRevoke(invitation: Invitation) {
    revoke.mutate(invitation.invitationId, {
      onSuccess: () => toast.success(`Invitation to ${invitation.email} revoked`),
      onError: (err) =>
        toast.error(getApiError(err, "Could not revoke").message),
    });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm">Invitations</CardTitle>
        <Select
          value={status}
          onValueChange={(next) => setStatus(next as InvitationStatus)}
        >
          <SelectTrigger className="h-8 w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUSES.map((option) => (
              <SelectItem key={option} value={option} className="text-xs">
                {option.charAt(0) + option.slice(1).toLowerCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {!batchId ? (
          <p className="text-[11px] text-muted-foreground">
            Choose a batch to see the invitations issued for it.
          </p>
        ) : invitations.isLoading ? (
          <div className="space-y-1.5">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-md" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="Nothing here"
            description={`No ${status.toLowerCase()} invitations for this batch.`}
          />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((invitation) => (
              <li
                key={invitation.invitationId}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {invitation.email}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Invited {formatDate(invitation.invitedAt)} · Expires{" "}
                    {formatDate(invitation.expiresAt)}
                    {invitation.lastSentAt
                      ? ` · Last sent ${formatDate(invitation.lastSentAt)}`
                      : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant={STATUS_VARIANT[invitation.status]}>
                    {invitation.status}
                  </Badge>
                  {invitation.status !== "ACCEPTED" &&
                    invitation.status !== "REVOKED" && (
                      <>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs"
                          disabled={resend.isLoading}
                          onClick={() => handleResend(invitation)}
                        >
                          <RefreshCw className="mr-1 size-3.5" />
                          Resend
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                          disabled={revoke.isLoading}
                          onClick={() => setPendingRevoke(invitation)}
                        >
                          <Trash2 className="mr-1 size-3.5" />
                          Revoke
                        </Button>
                      </>
                    )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ConfirmDialog
        open={pendingRevoke !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRevoke(null);
        }}
        title="Revoke this invitation?"
        description={
          pendingRevoke
            ? `${pendingRevoke.email} will not be able to use the link they were sent. You can invite the address again afterwards.`
            : ""
        }
        confirmText="Revoke"
        variant="destructive"
        onConfirm={() => {
          if (pendingRevoke) handleRevoke(pendingRevoke);
          setPendingRevoke(null);
        }}
      />
    </Card>
  );
}
