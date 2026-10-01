"use client";

import * as React from "react";
import { Link, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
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
  useGetInvitationLink,
  useResendInvitation,
  useRevokeInvitation,
} from "../hooks/use-manual-enrollment";
import type { Invitation, InvitationStatus } from "../types";

type StatusFilter = InvitationStatus | "ALL";

const STATUS_FILTERS: StatusFilter[] = [
  "PENDING",
  "ACCEPTED",
  "EXPIRED",
  "REVOKED",
  "ALL",
];

const FILTER_LABEL: Record<StatusFilter, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  EXPIRED: "Expired",
  REVOKED: "Revoked",
  ALL: "All",
};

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

function describe(invitation: Invitation): string {
  const invited = `Invited ${formatDate(invitation.invitedAt)}`;
  if (invitation.status === "ACCEPTED") {
    return `${invited} · Accepted ${formatDate(invitation.acceptedAt)}`;
  }
  if (invitation.status === "REVOKED") {
    return `${invited} · Revoked ${formatDate(invitation.revokedAt)}`;
  }
  const expiry =
    invitation.status === "EXPIRED"
      ? `Expired ${formatDate(invitation.expiresAt)}`
      : `Expires ${formatDate(invitation.expiresAt)}`;
  const sent = invitation.lastSentAt
    ? ` · Last sent ${formatDate(invitation.lastSentAt)}`
    : "";
  return `${invited} · ${expiry}${sent}`;
}

export function BatchInvitationsPanel({
  batchId,
}: {
  batchId: string | null;
}) {
  const [status, setStatus] = React.useState<StatusFilter>("PENDING");
  const [pendingRevoke, setPendingRevoke] = React.useState<Invitation | null>(
    null,
  );
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [fallbackLink, setFallbackLink] = React.useState<{ id: string; url: string } | null>(null);

  const invitations = useBatchInvitations(
    batchId,
    status === "ALL" ? undefined : status,
  );
  const resend = useResendInvitation();
  const revoke = useRevokeInvitation();
  const getLink = useGetInvitationLink();

  const rows = invitations.data?.data ?? [];

  function handleResend(invitation: Invitation) {
    setBusyId(invitation.invitationId);
    resend.mutate(invitation.invitationId, {
      onSuccess: (result) =>
        toast.success(
          result.revived
            ? `New invitation issued to ${invitation.email}`
            : `Invitation re-sent to ${invitation.email}`,
        ),
      onError: (err) =>
        toast.error(getApiError(err, "Could not resend").message),
      onSettled: () => setBusyId(null),
    });
  }

  function handleRevoke(invitation: Invitation) {
    setBusyId(invitation.invitationId);
    revoke.mutate(invitation.invitationId, {
      onSuccess: (result) =>
        toast.success(
          result.alreadyRevoked
            ? `Invitation to ${invitation.email} was already revoked`
            : `Invitation to ${invitation.email} revoked`,
        ),
      onError: (err) =>
        toast.error(getApiError(err, "Could not revoke").message),
      onSettled: () => setBusyId(null),
    });
  }

  function handleCopyLink(invitation: Invitation) {
    setBusyId(invitation.invitationId);
    getLink.mutate(invitation.invitationId, {
      onSuccess: (result) => {
        if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(result.acceptUrl).then(
            () => toast.success(`Accept link copied for ${invitation.email}`),
            () => setFallbackLink({ id: invitation.invitationId, url: result.acceptUrl }),
          );
        } else {
          setFallbackLink({ id: invitation.invitationId, url: result.acceptUrl });
        }
      },
      onError: (err) =>
        toast.error(getApiError(err, "Could not get link").message),
      onSettled: () => setBusyId(null),
    });
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-2 pb-2">
        <CardTitle className="text-sm">Invitations</CardTitle>
        <Select
          value={status}
          onValueChange={(next) => setStatus(next as StatusFilter)}
        >
          <SelectTrigger className="h-8 w-[130px] text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((option) => (
              <SelectItem key={option} value={option} className="text-xs">
                {FILTER_LABEL[option]}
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
            description={
              status === "ALL"
                ? "No invitations have been issued for this batch."
                : `No ${status.toLowerCase()} invitations for this batch.`
            }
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
                    {describe(invitation)}
                  </p>
                  {fallbackLink?.id === invitation.invitationId && (
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Input
                        readOnly
                        value={fallbackLink.url}
                        className="h-7 text-[11px] font-mono"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 shrink-0 px-2 text-xs"
                        onClick={() => setFallbackLink(null)}
                      >
                        Dismiss
                      </Button>
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge variant={STATUS_VARIANT[invitation.status]}>
                    {invitation.status}
                  </Badge>
                  {invitation.status !== "ACCEPTED" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={busyId === invitation.invitationId}
                      onClick={() => handleCopyLink(invitation)}
                    >
                      <Link className="mr-1 size-3.5" />
                      Copy link
                    </Button>
                  )}
                  {invitation.status !== "ACCEPTED" && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs"
                      disabled={busyId === invitation.invitationId}
                      onClick={() => handleResend(invitation)}
                    >
                      <RefreshCw className="mr-1 size-3.5" />
                      {invitation.status === "PENDING" ? "Resend" : "Re-invite"}
                    </Button>
                  )}
                  {invitation.status === "PENDING" ||
                  invitation.status === "EXPIRED" ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                      disabled={busyId === invitation.invitationId}
                      onClick={() => setPendingRevoke(invitation)}
                    >
                      <Trash2 className="mr-1 size-3.5" />
                      Revoke
                    </Button>
                  ) : null}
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
