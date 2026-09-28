"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import {
  useBeginSetup,
  useCancelRotation,
  useSecondFactorStatus,
} from "../hooks/use-security";
import {
  ChangeAuthenticatorDialog,
  type RotationStep,
} from "./change-authenticator-dialog";
import { ProfileSheetBlock, StatusChip } from "./profile-sheet";

export function TwoFactorPanel() {
  const { data, isLoading } = useSecondFactorStatus();
  const cancel = useCancelRotation();
  const beginSetup = useBeginSetup();
  const starting = beginSetup.isLoading;
  const discarding = cancel.isLoading;
  const [step, setStep] = React.useState<RotationStep>({ kind: "closed" });

  function startSetup() {
    beginSetup.mutate(undefined, {
      onSuccess: (setup) => setStep({ kind: "scan", flow: "setup", setup }),
      onError: (err) =>
        toast.error(getApiError(err, "Could not start the setup").message),
    });
  }

  if (isLoading) {
    return (
      <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
        <Skeleton className="size-8 shrink-0 rounded-md" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-3 w-48" />
        </div>
        <Skeleton className="h-8 w-24 shrink-0 rounded-md" />
      </div>
    );
  }

  const enrolled = Boolean(data?.enrolled);
  const detail = enrolled
    ? `${data?.recoveryCodesRemaining ?? 0} recovery ${(data?.recoveryCodesRemaining ?? 0) === 1 ? "code" : "codes"} left${data?.required ? " · required for staff" : ""}`
    : data?.required
      ? "Required for staff. Turn it on now so the next sign-in stays smooth."
      : "Add an authenticator app for a one-time code at sign-in.";

  return (
    <ProfileSheetBlock>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <div
            className={cn(
              "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md",
              enrolled
                ? "bg-primary/10 text-primary"
                : "bg-muted text-muted-foreground",
            )}
          >
            <ShieldCheck className="size-4" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-medium text-foreground">
                Two-factor
              </h2>
              <StatusChip active={enrolled}>{enrolled ? "On" : "Off"}</StatusChip>
            </div>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
              {detail}
            </p>
          </div>
        </div>

        {enrolled ? (
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => setStep({ kind: "verify" })}
            >
              Change device
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-auto"
              onClick={() => setStep({ kind: "disable" })}
            >
              Turn off
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            className="w-full shrink-0 sm:w-auto"
            onClick={startSetup}
            disabled={starting}
          >
            {starting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Starting…
              </>
            ) : (
              "Turn on"
            )}
          </Button>
        )}
      </div>

      {enrolled && data?.rotationPending && (
        <div className="mt-2.5 flex flex-col gap-2 rounded-md border border-border bg-muted/60 px-2.5 py-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-muted-foreground">
            A device change was started but never finished. Your current app
            still works.
          </p>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-full sm:w-auto"
            onClick={() => cancel.mutate()}
            disabled={discarding}
          >
            {discarding ? "Discarding…" : "Discard"}
          </Button>
        </div>
      )}

      <ChangeAuthenticatorDialog step={step} setStep={setStep} />
    </ProfileSheetBlock>
  );
}
