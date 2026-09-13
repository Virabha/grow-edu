"use client";
import { Button } from "@/components/ui/button";
import { useVerifyEmail } from "@/features/auth/hooks/use-auth";
import { useSearchParams } from "next/navigation";
import { useEffect, Suspense, useRef } from "react";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "@/components/layout/auth-shell";

function EmailVerificationContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const verifyEmail = useVerifyEmail();
  const verifyStarted = useRef(false);
  useEffect(() => {
    if (token && !verifyStarted.current) {
      verifyStarted.current = true;
      verifyEmail.mutate(token);
    }
  }, [token, verifyEmail]);

  if (!token) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <XCircle className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Invalid verification link</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          The verification link is invalid or missing.
        </p>
        <Button asChild className="mt-5 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  if (verifyEmail.isLoading) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Loader2 className="size-5 animate-spin" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Verifying email</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Please wait while we confirm your address.
        </p>
      </AuthCard>
    );
  }

  if (verifyEmail.isSuccess) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
          <CheckCircle className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Email verified</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Your email is confirmed. You can now sign in.
        </p>
        <Button asChild className="mt-5 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  if (verifyEmail.isError) {
    return (
      <AuthCard>
        <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-destructive/10 text-destructive">
          <XCircle className="size-5" />
        </div>
        <h1 className="text-xl font-semibold tracking-tight">Verification failed</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {(verifyEmail.error as Error)?.message ||
            "The verification link is invalid or has expired."}
        </p>
        <Button asChild variant="outline" className="mt-5 w-full">
          <Link href="/login">Go to sign in</Link>
        </Button>
      </AuthCard>
    );
  }

  return null;
}

export default function EmailVerificationPage() {
  return (
    <Suspense
      fallback={
        <AuthCard>
          <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Loader2 className="size-5 animate-spin" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Loading…</h1>
        </AuthCard>
      }
    >
      <EmailVerificationContent />
    </Suspense>
  );
}
