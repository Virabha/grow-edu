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

export function PasswordPanel() {
  const changePassword = useChangePassword();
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
    <section className="px-3 py-3 sm:px-4 sm:py-3.5">
      <form onSubmit={onSubmit} className="space-y-2.5">
        <div className="flex flex-wrap items-end justify-between gap-2">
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
          <Button
            type="submit"
            size="sm"
            className="hidden sm:inline-flex"
            disabled={changePassword.isPending || !ready}
          >
            {changePassword.isPending ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                Saving…
              </>
            ) : (
              "Update"
            )}
          </Button>
        </div>

        <div className="grid gap-2 sm:grid-cols-3">
          <div className="min-w-0 space-y-1">
            <Label
              htmlFor="pw-current"
              className="text-[11px] text-muted-foreground"
            >
              Current
            </Label>
            <PasswordInput
              id="pw-current"
              autoComplete="current-password"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              disabled={changePassword.isPending}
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
              autoComplete="new-password"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              disabled={changePassword.isPending}
              aria-invalid={tooShort}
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
              autoComplete="new-password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              disabled={changePassword.isPending}
              aria-invalid={mismatch}
            />
          </div>
        </div>

        <Button
          type="submit"
          size="sm"
          className="w-full sm:hidden"
          disabled={changePassword.isPending || !ready}
        >
          {changePassword.isPending ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              Saving…
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </form>
    </section>
  );
}
