"use client";

import { useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthSplit } from "@/components/auth/auth-split";
import { useVerifyEmail } from "@/lib/hooks/use-auth";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const verifyEmail = useVerifyEmail();
  const started = useRef(false);

  useEffect(() => {
    if (token && !started.current) {
      started.current = true;
      verifyEmail.mutate(token);
    }
  }, [token, verifyEmail]);

  if (!token) {
    return (
      <AuthSplit
        eyebrow="Email verification"
        title="Invalid link."
        subtitle="The verification link is missing or has expired."
      >
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4">
            <XCircle className="size-5 shrink-0 text-destructive" />
            <p className="text-sm text-destructive">No verification token found in this link.</p>
          </div>
          <Button asChild className="w-full">
            <Link href="/login">Go to sign in</Link>
          </Button>
        </div>
      </AuthSplit>
    );
  }

  if (verifyEmail.isPending) {
    return (
      <AuthSplit
        eyebrow="Email verification"
        title="Verifying your email…"
        subtitle="Please wait while we confirm your address."
      >
        <div className="mt-8 flex items-center gap-3">
          <Loader2 className="size-5 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Confirming your email address…</p>
        </div>
      </AuthSplit>
    );
  }

  if (verifyEmail.isSuccess) {
    return (
      <AuthSplit
        eyebrow="Email verification"
        title="Email confirmed."
        subtitle="Your address has been verified. You can now sign in."
      >
        <div className="mt-8 space-y-4">
          <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/30">
            <CheckCircle2 className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm text-emerald-700 dark:text-emerald-300">Email verified successfully.</p>
          </div>
          <Button asChild className="w-full">
            <Link href="/login">Sign in</Link>
          </Button>
        </div>
      </AuthSplit>
    );
  }

  return (
    <AuthSplit
      eyebrow="Email verification"
      title="Verification failed."
      subtitle="The link may be invalid or has already been used."
    >
      <div className="mt-8 space-y-4">
        <div className="flex items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/10 p-4">
          <XCircle className="size-5 shrink-0 text-destructive" />
          <p className="text-sm text-destructive">
            {(verifyEmail.error as Error)?.message || "The verification link is invalid or has expired."}
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </div>
    </AuthSplit>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <AuthSplit
          eyebrow="Email verification"
          title="Loading…"
          subtitle=""
        >
          <div className="mt-8 flex items-center gap-3">
            <Loader2 className="size-5 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading…</p>
          </div>
        </AuthSplit>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
