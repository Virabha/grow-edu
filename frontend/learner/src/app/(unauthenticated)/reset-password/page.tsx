"use client";

import { useState, Suspense } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { Eye, EyeOff, Lock, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useResetPassword } from "@/lib/hooks/use-auth";
import { getApiError } from "@/lib/api/errors";
import { ThemeToggle } from "@/components/theme-toggle";

const resetSchema = z
  .object({
    password: z.string().min(8, "At least 8 characters"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetFormValues = z.infer<typeof resetSchema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const reset = useResetPassword();
  const loading = reset.isPending;

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: ResetFormValues) => {
    if (!token) {
      toast.error("Invalid or missing reset token.");
      return;
    }
    try {
      await reset.mutateAsync({ token, newPassword: data.password });
      setSubmitted(true);
      toast.success("Password reset successfully!");
    } catch (err) {
      const apiError = getApiError(err, "Reset failed. The link may have expired.");
      toast.error(apiError.message);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<ResetFormValues>, { message });
      }
    }
  };

  if (!token) {
    return (
      <div>
        <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <Lock className="size-6" />
        </div>
        <h1 className="font-display mt-5 text-3xl font-medium leading-tight tracking-tight text-foreground">
          Invalid link.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          This reset link is invalid or has expired. Please request a new one.
        </p>
        <Link
          href="/forgot-password"
          className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          <ArrowLeft className="size-3.5" /> Request new link
        </Link>
      </div>
    );
  }

  if (submitted) {
    return (
      <div>
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
          <CheckCircle2 className="size-6" />
        </div>
        <h1 className="font-display mt-5 text-3xl font-medium leading-tight tracking-tight text-foreground">
          Password reset.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          You can now sign in with your new password.
        </p>
        <Button
          asChild
          className="mt-7 h-11 gap-2 rounded-lg px-6 font-semibold"
        >
          <Link href="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Set a new password
      </p>
      <h1 className="font-display mt-3 text-4xl font-medium leading-tight tracking-tight text-foreground">
        Reset.
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Pick a password you&apos;ll remember — strong enough to keep things
        safe.
      </p>

      <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
        <div>
          <label
            htmlFor="reset-password"
            className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            New password
          </label>
          <div className="relative">
            <input
              type={showPass ? "text" : "password"}
              id="reset-password"
              {...register("password")}
              disabled={loading}
              placeholder="Min. 8 characters"
              className="w-full rounded-lg border border-input bg-card px-4 py-3 pr-11 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowPass((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showPass ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-xs text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="reset-confirm"
            className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
          >
            Confirm password
          </label>
          <div className="relative">
            <input
              type={showConfirm ? "text" : "password"}
              id="reset-confirm"
              {...register("confirmPassword")}
              disabled={loading}
              placeholder="Re-enter password"
              className="w-full rounded-lg border border-input bg-card px-4 py-3 pr-11 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
            />
            <button
              type="button"
              onClick={() => setShowConfirm((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            >
              {showConfirm ? (
                <EyeOff className="size-4" />
              ) : (
                <Eye className="size-4" />
              )}
            </button>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1.5 text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="h-11 w-full gap-2 rounded-lg font-semibold"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Resetting…
            </>
          ) : (
            <>Reset password</>
          )}
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
      >
        <ArrowLeft className="size-3.5" /> Back to sign in
      </Link>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="hidden w-[min(42%,28rem)] flex-col justify-between border-r border-border bg-card p-10 lg:flex">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={40}
              height={40}
              className="rounded-md"
            />
            <span className="text-lg font-semibold tracking-tight">grotutor</span>
          </Link>
          <Link href="/" className="font-mono text-xs text-muted-foreground hover:text-foreground">
            Home
          </Link>
        </div>
        <div className="max-w-sm">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            Account recovery
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight">
            Set a new password for this lab account.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Passwords are stored hashed. Pick something you can type again on
            the next login.
          </p>
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">grotutor control surface</p>
      </aside>

      <main className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="text-lg font-semibold">grotutor</span>
          </Link>
          <ThemeToggle compact />
        </div>

        <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-6 sm:items-center sm:px-6 sm:py-12">
          <div className="absolute right-4 top-4 hidden lg:block">
            <ThemeToggle compact />
          </div>
          <div className="w-full max-w-sm">
            <Suspense
              fallback={
                <div className="flex justify-center py-12">
                  <Loader2 className="size-6 animate-spin text-primary" />
                </div>
              }
            >
              <ResetPasswordForm />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  );
}
