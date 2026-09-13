"use client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useForgotPassword } from "@/features/auth/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { getApiError } from "@/lib/api/errors";
import type { FieldPath } from "react-hook-form";
import Link from "next/link";
import { CheckCircle, AlertCircle } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { AuthCard } from "@/components/layout/auth-shell";

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email address"),
});
type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const forgotPassword = useForgotPassword();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitSuccessful },
  } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
  });
  useEffect(() => {
    if (forgotPassword.isError) {
      const apiError = getApiError(
        forgotPassword.error,
        "Failed to send reset email. Please try again.",
      );
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<ForgotPasswordFormData>, {
          type: "server",
          message,
        });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }, [forgotPassword.isError, forgotPassword.error, setError]);

  if (isSubmitSuccessful && forgotPassword.isSuccess) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <CheckCircle className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          We sent a password reset link to your email address.
        </p>
        <p className="mt-3 text-xs text-muted-foreground">
          Didn&apos;t receive it? Check spam or try again.
        </p>
        <Button asChild variant="outline" className="mt-5 w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Account
      </p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">
        Forgot password
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Enter your email and we will send a reset link.
      </p>
      <form
        onSubmit={handleSubmit((data) => forgotPassword.mutate(data))}
        className="mt-5 space-y-4"
      >
        {forgotPassword.isError && (
          <div className="flex items-center gap-2 rounded-md border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" />
            <span>
              {forgotPassword.error instanceof Error
                ? forgotPassword.error.message
                : "Failed to send reset email. Please try again."}
            </span>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            {...register("email")}
            disabled={forgotPassword.isLoading}
          />
          {errors.email && (
            <p className="text-xs text-destructive">{errors.email.message}</p>
          )}
        </div>
        <Button type="submit" className="w-full" disabled={forgotPassword.isLoading}>
          {forgotPassword.isLoading ? "Sending…" : "Send reset link"}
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
