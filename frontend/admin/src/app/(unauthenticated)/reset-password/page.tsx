"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useResetPassword } from "@/features/auth/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getApiError } from "@/lib/api/errors";
import type { FieldPath } from "react-hook-form";
import { useSearchParams } from "next/navigation";
import { CheckCircle, AlertCircle } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect } from "react";
import { toast } from "sonner";
import { AuthCard } from "@/components/layout/auth-shell";

const resetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });
type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const resetPassword = useResetPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitSuccessful },
  } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
  });
  useEffect(() => {
    if (resetPassword.isError) {
      const apiError = getApiError(
        resetPassword.error,
        "Failed to reset password. Please try again.",
      );
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<ResetPasswordFormData>, {
          type: "server",
          message,
        });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }, [resetPassword.isError, resetPassword.error, setError]);

  const onSubmit = (data: ResetPasswordFormData) => {
    if (!token) return;
    resetPassword.mutate({ token, newPassword: data.newPassword });
  };

  if (!token) {
    return (
      <AuthCard>
        <h1 className="text-xl font-semibold tracking-tight">Invalid reset link</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          This password reset link is invalid or has expired.
        </p>
        <Button asChild className="mt-5 w-full">
          <Link href="/forgot-password">Request a new link</Link>
        </Button>
      </AuthCard>
    );
  }

  if (isSubmitSuccessful && resetPassword.isSuccess) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <CheckCircle className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Password reset</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          You can now sign in with your new password.
        </p>
        <Button asChild className="mt-5 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <h1 className="text-xl font-semibold tracking-tight">Reset password</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">Enter a new password.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
        {resetPassword.isError && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              {resetPassword.error instanceof Error
                ? resetPassword.error.message
                : "Failed to reset password. The link may have expired."}
            </span>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="newPassword">New password</Label>
          <Input
            id="newPassword"
            type="password"
            placeholder="••••••••"
            {...register("newPassword")}
            disabled={resetPassword.isLoading}
          />
          {errors.newPassword && (
            <p className="text-xs text-destructive">{errors.newPassword.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm password</Label>
          <Input
            id="confirmPassword"
            type="password"
            placeholder="••••••••"
            {...register("confirmPassword")}
            disabled={resetPassword.isLoading}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={resetPassword.isLoading}>
          {resetPassword.isLoading ? "Resetting…" : "Reset password"}
        </Button>
        <p className="text-center text-sm">
          <Link href="/login" className="text-primary hover:underline">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthCard>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthCard>
          <h1 className="text-xl font-semibold tracking-tight">Loading…</h1>
        </AuthCard>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
