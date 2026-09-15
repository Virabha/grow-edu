"use client";

import { Check, Copy, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";
import QRCode from "react-qr-code";
import type { UseFormReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import type { SecondFactorSetupPayload } from "@/features/auth/types";

export const loginInputClass =
  "h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/55 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100";

export const loginLabelClass =
  "mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground";

export const loginErrorClass = "mt-1.5 text-xs text-destructive";

export type CredentialsFields = { email: string; password: string };
export type CodeFields = { code: string };

export function CredentialsForm({
  form,
  loading,
  onSubmit,
}: {
  form: UseFormReturn<CredentialsFields>;
  loading: boolean;
  onSubmit: (data: CredentialsFields) => void;
}) {
  return (
    <>
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Admin console
      </p>
      <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight">
        Sign in
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Enter your credentials to access the dashboard.
      </p>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mt-6 space-y-4"
        aria-label="Login form"
      >
        <div>
          <label htmlFor="email" className={loginLabelClass}>
            Email
          </label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="admin@grotutor.com"
            className={loginInputClass}
            {...form.register("email")}
            disabled={loading}
          />
          {form.formState.errors.email ? (
            <p className={loginErrorClass} role="alert">
              {form.formState.errors.email.message}
            </p>
          ) : null}
        </div>
        <div>
          <div className="mb-2 flex items-end justify-between">
            <label htmlFor="password" className={loginLabelClass}>
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
            >
              Forgot?
            </Link>
          </div>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Your password"
            className={loginInputClass}
            {...form.register("password")}
            disabled={loading}
          />
          {form.formState.errors.password ? (
            <p className={loginErrorClass} role="alert">
              {form.formState.errors.password.message}
            </p>
          ) : null}
        </div>
        <Button
          type="submit"
          disabled={loading}
          className="w-full gap-2 rounded-md"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Signing in…
            </>
          ) : (
            "Sign in"
          )}
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Need access?{" "}
          <Link
            href="/signup"
            className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Apply here
          </Link>
          .
        </p>
      </form>
    </>
  );
}

export function ChallengeForm({
  form,
  loading,
  onSubmit,
  onStartOver,
}: {
  form: UseFormReturn<CodeFields>;
  loading: boolean;
  onSubmit: (data: CodeFields) => void;
  onStartOver: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
          <ShieldCheck className="size-5 text-primary" />
        </span>
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Two-step verification
        </p>
      </div>
      <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight">
        Enter your code
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Open your authenticator app and enter the 6-digit code, or paste a
        recovery code.
      </p>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mt-6 space-y-4"
        aria-label="Two-factor verification form"
      >
        <div>
          <label htmlFor="code" className={loginLabelClass}>
            Code
          </label>
          <Input
            id="code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            className={loginInputClass}
            {...form.register("code")}
            disabled={loading}
          />
          {form.formState.errors.code ? (
            <p className={loginErrorClass} role="alert">
              {form.formState.errors.code.message}
            </p>
          ) : null}
        </div>
        <Button type="submit" disabled={loading} className="w-full gap-2">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Verifying…
            </>
          ) : (
            "Verify"
          )}
        </Button>
        <p className="text-center text-[11px] text-muted-foreground">
          Wrong account?{" "}
          <button
            type="button"
            onClick={onStartOver}
            className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Start over
          </button>
          .
        </p>
      </form>
    </>
  );
}

export function SetupForm({
  form,
  loading,
  setup,
  copied,
  onCopy,
  onSubmit,
}: {
  form: UseFormReturn<CodeFields>;
  loading: boolean;
  setup: SecondFactorSetupPayload;
  copied: "secret" | "uri" | "recovery" | null;
  onCopy: (text: string, which: "secret" | "uri" | "recovery") => void;
  onSubmit: (data: CodeFields) => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10">
          <ShieldAlert className="size-5 text-primary" />
        </span>
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
          Set up two-factor auth
        </p>
      </div>
      <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight">
        Secure your account
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Scan the code with your authenticator app, or enter the key, then type
        the 6-digit code it shows.
      </p>
      <div className="mt-6 space-y-4">
        <div>
          <p className={loginLabelClass}>Scan with your authenticator app</p>
          <div className="flex justify-center rounded-md border border-input bg-white p-4">
            <QRCode
              value={setup.otpauthUri}
              size={192}
              aria-label="QR code for authenticator app setup"
            />
          </div>
        </div>
        <CopyRow
          label="Authenticator URI"
          value={setup.otpauthUri}
          copied={copied === "uri"}
          onCopy={() => onCopy(setup.otpauthUri, "uri")}
        />
        <CopyRow
          label="Secret key"
          value={setup.secret}
          copied={copied === "secret"}
          wrap
          onCopy={() => onCopy(setup.secret, "secret")}
        />
        <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-destructive">
              Save your recovery codes — shown once only
            </p>
            <button
              type="button"
              aria-label="Copy all recovery codes"
              onClick={() => onCopy(setup.recoveryCodes.join("\n"), "recovery")}
              className="flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-destructive hover:bg-destructive/10"
            >
              {copied === "recovery" ? (
                <>
                  <Check className="size-3" /> Copied
                </>
              ) : (
                <>
                  <Copy className="size-3" /> Copy all
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {setup.recoveryCodes.map((code) => (
              <span key={code} className="font-mono text-xs">
                {code}
              </span>
            ))}
          </div>
        </div>
      </div>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="mt-6 space-y-5"
        aria-label="Confirm two-factor setup"
      >
        <div>
          <label htmlFor="setup-code" className={loginLabelClass}>
            6-digit code from your authenticator
          </label>
          <Input
            id="setup-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            className={loginInputClass}
            {...form.register("code")}
            disabled={loading}
          />
          {form.formState.errors.code ? (
            <p className={loginErrorClass} role="alert">
              {form.formState.errors.code.message}
            </p>
          ) : null}
        </div>
        <Button type="submit" disabled={loading} className="w-full gap-2">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Confirming…
            </>
          ) : (
            "Confirm and sign in"
          )}
        </Button>
      </form>
    </>
  );
}

function CopyRow({
  label,
  value,
  copied,
  wrap,
  onCopy,
}: {
  label: string;
  value: string;
  copied: boolean;
  wrap?: boolean;
  onCopy: () => void;
}) {
  return (
    <div>
      <p className={loginLabelClass}>{label}</p>
      <div className="flex items-center gap-2 rounded-md border border-input bg-muted px-3 py-2">
        <span
          className={
            wrap
              ? "flex-1 break-all font-mono text-xs"
              : "flex-1 truncate font-mono text-xs"
          }
        >
          {value}
        </span>
        <button
          type="button"
          aria-label={`Copy ${label}`}
          onClick={onCopy}
          className="shrink-0 rounded p-1 text-muted-foreground hover:text-foreground"
        >
          {copied ? (
            <Check className="size-3.5 text-primary" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </div>
    </div>
  );
}
