"use client";

import * as React from "react";
import QRCode from "react-qr-code";
import { toast } from "sonner";
import { Check, Copy, Loader2, ShieldCheck, Smartphone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Skeleton } from "@/components/ui/skeleton";
import { getApiError } from "@/lib/api/errors";
import {
  SecondFactorSetup,
  useBeginRotation,
  useBeginSetup,
  useCancelRotation,
  useChangePassword,
  useConfirmRotation,
  useConfirmSetup,
  useSecondFactorStatus,
} from "../hooks/use-security";
import { DeviceList } from "./device-list";

type Flow = "setup" | "rotate";

type RotationStep =
  | { kind: "closed" }
  | { kind: "verify" }
  | { kind: "scan"; flow: Flow; setup: SecondFactorSetup }
  | { kind: "done"; flow: Flow; recoveryCodes: string[] };

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = React.useState(false);

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
    >
      {copied ? (
        <Check className="size-3.5 text-primary" />
      ) : (
        <Copy className="size-3.5" />
      )}
    </button>
  );
}

function ChangeAuthenticatorDialog({
  step,
  setStep,
}: {
  step: RotationStep;
  setStep: (step: RotationStep) => void;
}) {
  const [password, setPassword] = React.useState("");
  const [currentCode, setCurrentCode] = React.useState("");
  const [newCode, setNewCode] = React.useState("");

  const begin = useBeginRotation();
  const confirm = useConfirmRotation();
  const confirmSetup = useConfirmSetup();
  const cancel = useCancelRotation();

  const flow = step.kind === "scan" || step.kind === "done" ? step.flow : null;
  const confirming = flow === "setup" ? confirmSetup : confirm;

  function reset() {
    setPassword("");
    setCurrentCode("");
    setNewCode("");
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

  function onConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (step.kind !== "scan") return;
    const isSetup = step.flow === "setup";
    confirming.mutate(newCode.trim(), {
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

  return (
    <Dialog
      open={step.kind !== "closed"}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        {step.kind === "verify" && (
          <form onSubmit={onVerify}>
            <DialogHeader>
              <DialogTitle>Change your authenticator device</DialogTitle>
              <DialogDescription>
                Confirm it is you. Your current authenticator keeps working
                until the new one is confirmed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="rotate-password">Account password</Label>
                <PasswordInput
                  id="rotate-password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={begin.isPending}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="rotate-code">Code from your old device</Label>
                <Input
                  id="rotate-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={currentCode}
                  onChange={(e) => setCurrentCode(e.target.value)}
                  disabled={begin.isPending}
                />
                <p className="text-xs text-muted-foreground">
                  Lost the old device? Use one of your recovery codes here
                  instead.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={close}
                disabled={begin.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  begin.isPending ||
                  password.length === 0 ||
                  currentCode.trim().length < 6
                }
              >
                {begin.isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Checking…
                  </>
                ) : (
                  "Continue"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "scan" && (
          <form onSubmit={onConfirm}>
            <DialogHeader>
              <DialogTitle>
                {step.flow === "setup"
                  ? "Scan this in your authenticator app"
                  : "Scan this on your new device"}
              </DialogTitle>
              <DialogDescription>
                {step.flow === "setup"
                  ? "Add it to an authenticator app such as Google Authenticator, then type the code it shows."
                  : "Add it to the authenticator app on your new phone, then type the code it shows."}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="flex justify-center rounded-lg border border-input bg-white p-4">
                <QRCode
                  value={step.setup.otpauthUri}
                  size={168}
                  aria-label="QR code for your new authenticator"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Or enter this key by hand</Label>
                <div className="flex items-center gap-2 rounded-lg border border-input bg-muted px-3 py-2">
                  <span className="flex-1 break-all font-mono text-xs">
                    {step.setup.secret}
                  </span>
                  <CopyButton value={step.setup.secret} label="Copy secret" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rotate-new-code">
                  {step.flow === "setup"
                    ? "6-digit code from the app"
                    : "6-digit code from the new device"}
                </Label>
                <Input
                  id="rotate-new-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="000000"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  disabled={confirming.isPending}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="ghost"
                onClick={close}
                disabled={confirming.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={confirming.isPending || newCode.trim().length < 6}
              >
                {confirming.isPending ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Confirming…
                  </>
                ) : step.flow === "setup" ? (
                  "Turn on two-factor"
                ) : (
                  "Confirm new device"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}

        {step.kind === "done" && (
          <>
            <DialogHeader>
              <DialogTitle>
                {step.flow === "setup"
                  ? "Two-factor is on"
                  : "New device confirmed"}
              </DialogTitle>
              <DialogDescription>
                {step.flow === "setup"
                  ? "Save these recovery codes somewhere safe. They are shown once, and each one gets you in if you lose the app."
                  : "Your old authenticator no longer works. Save these recovery codes — they replace the previous set and are shown once."}
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-destructive">
                  Recovery codes
                </p>
                <CopyButton
                  value={step.recoveryCodes.join("\n")}
                  label="Copy all recovery codes"
                />
              </div>
              <div className="grid grid-cols-2 gap-1">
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
                onClick={() => {
                  reset();
                  setStep({ kind: "closed" });
                }}
              >
                I have saved them
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function TwoFactorCard() {
  const { data, isLoading } = useSecondFactorStatus();
  const cancel = useCancelRotation();
  const beginSetup = useBeginSetup();
  const [step, setStep] = React.useState<RotationStep>({ kind: "closed" });

  function startSetup() {
    beginSetup.mutate(undefined, {
      onSuccess: (setup) => setStep({ kind: "scan", flow: "setup", setup }),
      onError: (err) =>
        toast.error(getApiError(err, "Could not start the setup").message),
    });
  }

  if (isLoading) {
    return <Skeleton className="h-40 w-full rounded-lg" />;
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm">
          <ShieldCheck className="size-4 text-muted-foreground" />
          Two-factor authentication
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {data?.enrolled ? (
          <>
            <div className="space-y-1">
              <p className="text-sm text-foreground">
                On — codes come from your authenticator app.
              </p>
              <p className="text-xs text-muted-foreground">
                {data.recoveryCodesRemaining} recovery{" "}
                {data.recoveryCodesRemaining === 1 ? "code" : "codes"} left.
                {data.required ? " Staff accounts cannot turn this off." : ""}
              </p>
            </div>

            {data.rotationPending && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-input bg-muted px-3 py-2">
                <p className="text-xs text-muted-foreground">
                  A device change was started but never confirmed. Your current
                  authenticator still works.
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => cancel.mutate()}
                  disabled={cancel.isPending}
                >
                  Discard it
                </Button>
              </div>
            )}

            <Button
              variant="outline"
              onClick={() => setStep({ kind: "verify" })}
            >
              <Smartphone className="mr-2 size-4" />
              Change authenticator device
            </Button>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {data?.required
                ? "Off. Staff accounts need this, so you will be asked for it at your next sign-in — set it up here instead."
                : "Not set up on this account."}
            </p>
            <Button
              variant="outline"
              onClick={startSetup}
              disabled={beginSetup.isPending}
            >
              {beginSetup.isPending ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Starting…
                </>
              ) : (
                <>
                  <Smartphone className="mr-2 size-4" />
                  Set up two-factor
                </>
              )}
            </Button>
          </>
        )}
      </CardContent>

      <ChangeAuthenticatorDialog step={step} setStep={setStep} />
    </Card>
  );
}

function PasswordCard() {
  const changePassword = useChangePassword();
  const [form, setForm] = React.useState({
    current: "",
    next: "",
    confirm: "",
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.next.length < 8) {
      toast.error("Use at least 8 characters");
      return;
    }
    if (form.next !== form.confirm) {
      toast.error("Passwords do not match");
      return;
    }

    changePassword.mutate(
      { currentPassword: form.current, newPassword: form.next },
      {
        onSuccess: (result) => {
          const ended = result.otherSessionsEnded ?? 0;
          toast.success(
            ended > 0
              ? `Password updated. ${ended} other ${ended === 1 ? "device was" : "devices were"} signed out.`
              : "Password updated",
          );
          setForm({ current: "", next: "", confirm: "" });
        },
        onError: (err) =>
          toast.error(
            getApiError(err, "Could not change your password").message,
          ),
      },
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">Change password</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="pw-current">Current password</Label>
            <PasswordInput
              id="pw-current"
              autoComplete="current-password"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              disabled={changePassword.isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-next">New password</Label>
            <PasswordInput
              id="pw-next"
              autoComplete="new-password"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              disabled={changePassword.isPending}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pw-confirm">Repeat new password</Label>
            <PasswordInput
              id="pw-confirm"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              disabled={changePassword.isPending}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Use at least 8 characters. Changing it signs out your other devices.
          </p>
          <Button
            type="submit"
            disabled={
              changePassword.isPending ||
              form.current.length === 0 ||
              form.next.length === 0
            }
          >
            {changePassword.isPending ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Saving…
              </>
            ) : (
              "Change password"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function SecuritySection() {
  return (
    <div className="grid max-w-3xl gap-4 md:grid-cols-2">
      <PasswordCard />
      <TwoFactorCard />
      <div className="md:col-span-2">
        <DeviceList />
      </div>
    </div>
  );
}
