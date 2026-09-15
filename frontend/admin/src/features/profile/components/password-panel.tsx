"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import { useChangePassword } from "../hooks/use-security";
import { ProfileSheetBlock } from "./profile-sheet";

export function PasswordPanel() {
  const changePassword = useChangePassword();
  const saving = changePassword.isLoading;
  const [form, setForm] = React.useState({
    current: "",
    next: "",
    confirm: "",
  });

  const tooShort = form.next.length > 0 && form.next.length < 8;
  const mismatch = form.confirm.length > 0 && form.next !== form.confirm;
  const ready =
    form.current.length > 0 &&
    form.next.length >= 8 &&
    form.next === form.confirm;

  function hint() {
    if (tooShort) return "Use at least 8 characters.";
    if (mismatch) return "New passwords do not match.";
    if (ready) return "Other devices will be signed out.";
    return "8+ characters. Other devices will be signed out.";
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (tooShort) {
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
    <ProfileSheetBlock>
      <form onSubmit={onSubmit} className="space-y-2.5">
        <div>
          <h2 className="text-sm font-medium text-foreground">Password</h2>
          <p
            className={cn(
              "mt-0.5 text-[11px] leading-tight",
              tooShort || mismatch
                ? "text-destructive"
                : "text-muted-foreground",
            )}
            aria-live="polite"
          >
            {hint()}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="pw-current"
              className="text-[11px] text-muted-foreground"
            >
              Current
            </Label>
            <PasswordInput
              id="pw-current"
              name="current-password"
              autoComplete="current-password"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              disabled={saving}
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="pw-next"
              className="text-[11px] text-muted-foreground"
            >
              New
            </Label>
            <PasswordInput
              id="pw-next"
              name="new-password"
              autoComplete="new-password"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              disabled={saving}
              aria-invalid={tooShort}
              className={
                tooShort
                  ? "border-destructive focus-visible:ring-destructive"
                  : undefined
              }
            />
          </div>
          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="pw-confirm"
              className="text-[11px] text-muted-foreground"
            >
              Repeat new
            </Label>
            <PasswordInput
              id="pw-confirm"
              name="new-password-confirm"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              disabled={saving}
              aria-invalid={mismatch}
              className={
                mismatch
                  ? "border-destructive focus-visible:ring-destructive"
                  : undefined
              }
            />
          </div>
          <Button
            type="submit"
            size="sm"
            className="w-full sm:col-span-3 sm:ml-auto sm:w-auto lg:col-span-1"
            disabled={saving || !ready}
          >
            {saving ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Saving…
              </>
            ) : (
              "Update"
            )}
          </Button>
        </div>
      </form>
    </ProfileSheetBlock>
  );
}
