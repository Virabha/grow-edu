"use client";

import * as React from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { getApiError } from "@/lib/api/errors";
import {
  SecondFactorSetup,
  useBeginRotation,
  useCancelRotation,
  useConfirmRotation,
  useConfirmSetup,
  useDisableSecondFactor,
} from "../hooks/use-security";
import { CopyButton } from "./copy-button";

type Flow = "setup" | "rotate";

export type RotationStep =
  | { kind: "closed" }
  | { kind: "verify" }
  | { kind: "disable" }
  | { kind: "scan"; flow: Flow; setup: SecondFactorSetup }
  | { kind: "done"; flow: Flow; recoveryCodes: string[] };

export function ChangeAuthenticatorDialog({
  step,
  setStep,
}: {
  step: RotationStep;
  setStep: (step: RotationStep) => void;
}) {
  const [password, setPassword] = React.useState("");
  const [currentCode, setCurrentCode] = React.useState("");
  const [newCode, setNewCode] = React.useState("");
  const [disableCode, setDisableCode] = React.useState("");

  const begin = useBeginRotation();
  const confirm = useConfirmRotation();
  const confirmSetup = useConfirmSetup();
  const cancel = useCancelRotation();
  const disable = useDisableSecondFactor();

  const flow = step.kind === "scan" || step.kind === "done" ? step.flow : null;
  const confirming = flow === "setup" ? confirmSetup : confirm;

  function reset() {
    setPassword("");
    setCurrentCode("");
    setNewCode("");
    setDisableCode("");
  }

  function close() {
    if (step.kind === "scan" && step.flow === "rotate") {
      cancel.mutate(undefined, {
        onError: () =>
          toast.error(
            "We could not undo the device change. Reopen it to finish or cancel.",
          ),
      });
    }
    reset();
    setStep({ kind: "closed" });
  }

  function onVerify(e: React.FormEvent) {
    e.preventDefault();
    begin.mutate(
      { password, code: currentCode.trim() },
      {
        onSuccess: (setup) => {
          setPassword("");
          setCurrentCode("");
          setStep({ kind: "scan", flow: "rotate", setup });
        },
        onError: (err) =>
          toast.error(getApiError(err, "Could not start the change").message),
      },
    );
  }

  function onDisable(e: React.FormEvent) {
    e.preventDefault();
    disable.mutate(disableCode.trim(), {
      onSuccess: () => {
        reset();
        setStep({ kind: "closed" });
        toast.success("Two-factor is off for this account");
      },
      onError: (err) =>
        toast.error(getApiError(err, "That code was not accepted").message),
    });
  }

  function submitNewCode(code: string) {
    if (step.kind !== "scan") return;
    const trimmed = code.trim();
    if (trimmed.length < 6 || confirming.isLoading) return;
    const isSetup = step.flow === "setup";
    confirming.mutate(trimmed, {
      onSuccess: (result) => {
        setNewCode("");
        setStep({
          kind: "done",
          flow: step.flow,
          recoveryCodes: result.recoveryCodes,
        });
        toast.success(
          isSetup
            ? "Two-factor is on for this account"
            : "Two-factor moved to your new device",
        );
      },
      onError: (err) =>
        toast.error(getApiError(err, "That code was not accepted").message),
    });
  }

  function onNewCodeChange(value: string) {
    const next = value.replace(/\D/g, "").slice(0, 6);
    setNewCode(next);
    if (next.length === 6) submitNewCode(next);
  }

  return (
    <Dialog
      open={step.kind !== "closed"}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        {step.kind === "verify" && (
          <form onSubmit={onVerify} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Confirm it is you</DialogTitle>
              <DialogDescription>
                Your current authenticator keeps working until the new one is
                confirmed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="rotate-password" className="text-[11px] text-muted-foreground">
                  Account password
                </Label>
                <PasswordInput
                  id="rotate-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={begin.isLoading}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="rotate-code" className="text-[11px] text-muted-foreground">
                  Code from your old device
                </Label>
                <Input
                  id="rotate-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={currentCode}
                  onChange={(e) => setCurrentCode(e.target.value)}
                  disabled={begin.isLoading}
                  className="font-mono tracking-widest"
                />
                <p className="text-[11px] text-muted-foreground">
                  Lost the device? Paste a recovery code instead.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={close}
                disabled={begin.isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={
                  begin.isLoading ||
                  password.length === 0 ||
                  currentCode.trim().length < 6
                }
              >
                {begin.isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Checking…
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "disable" && (
          <form onSubmit={onDisable} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Turn off two-factor</DialogTitle>
              <DialogDescription>
                Enter a code from your authenticator to confirm. You can turn it
                back on any time.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-1">
              <Label htmlFor="disable-code" className="text-[11px] text-muted-foreground">
                Current code
              </Label>
              <Input
                id="disable-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="000000"
                value={disableCode}
                onChange={(e) => setDisableCode(e.target.value)}
                disabled={disable.isLoading}
                className="font-mono tracking-widest"
              />
              <p className="text-[11px] text-muted-foreground">
                Lost the device? Paste a recovery code instead.
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={close}
                disabled={disable.isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                size="sm"
                disabled={disable.isLoading || disableCode.trim().length < 6}
              >
                {disable.isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Turning off…
                  </>
                ) : (
                  "Turn off"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "scan" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitNewCode(newCode);
            }}
            className="space-y-4"
          >
            <DialogHeader>
              <DialogTitle>
                {step.flow === "setup"
                  ? "Scan with your authenticator"
                  : "Scan on your new device"}
              </DialogTitle>
              <DialogDescription>
                Open Google Authenticator or a similar app, then type the
                6-digit code. It confirms automatically.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <div className="flex justify-center rounded-md border border-input bg-white p-3">
                <QRCode
                  value={step.setup.otpauthUri}
                  size={148}
                  aria-label="QR code for your authenticator"
                />
              </div>

              <div className="flex items-center gap-2 rounded-md border border-input bg-muted px-2.5 py-1.5">
                <span className="min-w-0 flex-1 break-all font-mono text-[11px] leading-snug">
                  {step.setup.secret}
                </span>
                <CopyButton value={step.setup.secret} label="Copy secret" />
              </div>

              <div className="space-y-1">
                <Label htmlFor="rotate-new-code" className="text-[11px] text-muted-foreground">
                  6-digit code
                </Label>
                <Input
                  id="rotate-new-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={newCode}
                  onChange={(e) => onNewCodeChange(e.target.value)}
                  disabled={confirming.isLoading}
                  className="h-11 text-center font-mono text-lg tracking-[0.4em]"
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={close}
                disabled={confirming.isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={confirming.isLoading || newCode.trim().length < 6}
              >
                {confirming.isLoading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Confirming…
                  </>
                ) : step.flow === "setup" ? (
                  "Turn on"
                ) : (
                  "Confirm device"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "done" && (
          <div className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {step.flow === "setup"
                  ? "Two-factor is on"
                  : "New device confirmed"}
              </DialogTitle>
              <DialogDescription>
                Save these recovery codes now. Each one works once if you lose
                the app.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-medium text-destructive">
                  Recovery codes
                </p>
                <CopyButton
                  value={step.recoveryCodes.join("\n")}
                  label="Copy all recovery codes"
                />
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                {step.recoveryCodes.map((code) => (
                  <span key={code} className="font-mono text-xs">
                    {code}
                  </span>
                ))}
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  reset();
                  setStep({ kind: "closed" });
                }}
              >
                I have saved them
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
