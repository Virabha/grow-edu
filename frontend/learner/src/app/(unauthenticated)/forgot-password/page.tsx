"use client";

import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { Mail, ArrowLeft, Loader2, CheckCircle2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useForgotPassword } from "@/lib/hooks/use-auth";
import { getApiError } from "@/lib/api/errors";
import { ThemeToggle } from "@/components/theme-toggle";

const forgotSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);
  const forgot = useForgotPassword();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const loading = forgot.isPending;

  const onSubmit = async (data: ForgotFormValues) => {
    try {
      await forgot.mutateAsync(data.email);
      setSubmitted(true);
      toast.success("Reset link sent to your email.");
    } catch (err) {
      const apiError = getApiError(err, "Something went wrong. Please try again.");
      toast.error(apiError.message);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<ForgotFormValues>, { message });
      }
    }
  };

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
            Reset the password for this lab account.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            We send a one-hour link to the email on the account. Nothing else
            changes until you confirm it.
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
            {submitted ? (
              <div>
                <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <CheckCircle2 className="size-6" />
                </div>
                <h1 className="font-display mt-5 text-3xl font-medium leading-tight tracking-tight text-foreground">
                  Check your email.
                </h1>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  We&apos;ve sent a reset link to your address. Check your
                  inbox — and your spam folder, just in case.
                </p>
                <Link
                  href="/login"
                  className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                >
                  <ArrowLeft className="size-3.5" /> Back to sign in
                </Link>
              </div>
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Reset your password
                </p>
                <h1 className="font-display mt-3 text-4xl font-medium leading-tight tracking-tight text-foreground">
                  Forgot it?
                </h1>
                <p className="mt-3 text-sm text-muted-foreground">
                  No problem. Enter the email tied to your account.
                </p>

                <form
                  className="mt-8 space-y-5"
                  onSubmit={handleSubmit(onSubmit)}
                >
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/55" />
                      <input
                        type="email"
                        id="forgot-email"
                        {...register("email")}
                        disabled={loading}
                        placeholder="you@somewhere.com"
                        className="w-full rounded-lg border border-input bg-card py-3 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-destructive">
                        {errors.email.message}
                      </p>
                    )}
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="h-11 w-full rounded-lg font-semibold"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Sending…
                      </>
                    ) : (
                      <>Send reset link</>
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
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
