"use client";
import { useState } from "react";
import { Check, Copy, Loader2, Link2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getApiError } from "@/lib/api/errors";
import { env } from "@/lib/env";
import {
  useIssueJoinLink,
  useRevokeJoinLinks,
  type JoinLink,
  type MyContract,
} from "../hooks/use-corporate";

function buildJoinUrl(token: string): string {
  const base = env.NEXT_PUBLIC_LEARNER_URL.replace(/\/$/, "");
  return `${base}/join?token=${token}`;
}

interface JoinLinkPanelProps {
  contract: MyContract;
}

export function JoinLinkPanel({ contract }: JoinLinkPanelProps) {
  const [issuedLink, setIssuedLink] = useState<JoinLink | null>(null);
  const [copied, setCopied] = useState(false);
  const issueLink = useIssueJoinLink();
  const revokeLinks = useRevokeJoinLinks();

  function handleIssue() {
    issueLink.mutate(
      { contractId: contract.contractId },
      {
        onSuccess: (link) => setIssuedLink(link),
        onError: (err) => {
          const { message } = getApiError(err, "Could not generate invite link");
          toast.error(message);
        },
      },
    );
  }

  function handleCopy() {
    if (!issuedLink) return;
    const url = buildJoinUrl(issuedLink.token);
    void navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  function handleRevoke() {
    if (
      !confirm(
        "Revoke all active invite links for this contract? Anyone with a previously shared link will no longer be able to join.",
      )
    ) {
      return;
    }
    revokeLinks.mutate(
      { contractId: contract.contractId },
      {
        onSuccess: (result) => {
          setIssuedLink(null);
          toast.success(
            result.revoked > 0
              ? `${result.revoked} invite link${result.revoked === 1 ? "" : "s"} revoked`
              : "No active links to revoke",
          );
        },
        onError: (err) => {
          const { message } = getApiError(err, "Could not revoke links");
          toast.error(message);
        },
      },
    );
  }

  if (!issuedLink) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-muted/30 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground">Invite via link</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Generate a self-service link your team can use to claim seats. Revoking a link disables all previously issued links for this contract.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleIssue}
            disabled={issueLink.isPending}
          >
            {issueLink.isPending ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <Link2 className="mr-1.5 size-3.5" />
            )}
            Generate link
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleRevoke}
            disabled={revokeLinks.isPending}
            title="Revoke all active invite links for this contract"
            className="text-muted-foreground hover:text-destructive"
          >
            {revokeLinks.isPending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Trash2 className="size-3.5" />
            )}
          </Button>
        </div>
      </div>
    );
  }

  const joinUrl = buildJoinUrl(issuedLink.token);
  const expiresDate = new Date(issuedLink.expiresAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="space-y-2 rounded-md border border-border bg-muted/30 px-4 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-foreground">Invite link</p>
        <span className="text-xs text-muted-foreground">Expires {expiresDate}</span>
      </div>
      <div className="flex items-center gap-2">
        <input
          readOnly
          value={joinUrl}
          className="min-w-0 flex-1 rounded-md border border-input bg-background px-3 py-1.5 font-mono text-xs text-muted-foreground focus:outline-none"
          onFocus={(e) => e.target.select()}
        />
        <Button size="sm" variant="outline" onClick={handleCopy} className="shrink-0 gap-1.5">
          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={handleRevoke}
          disabled={revokeLinks.isPending}
          title="Revoke all active invite links for this contract — anyone with a previously shared link can no longer join"
          className="shrink-0 text-muted-foreground hover:text-destructive"
        >
          {revokeLinks.isPending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Share this link with your team. Employees without an account will be prompted to create one. Revoking it invalidates <strong>all</strong> active links for this contract, including any previously issued.
      </p>
    </div>
  );
}
