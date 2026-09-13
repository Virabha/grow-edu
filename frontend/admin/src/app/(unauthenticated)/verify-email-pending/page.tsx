"use client";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { AuthCard } from "@/components/layout/auth-shell";

function EmailVerificationPendingContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "your email";
  return (
    <AuthCard>
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Verify
      </p>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">Check your email</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        We sent a verification link to{" "}
        <span className="font-medium text-foreground">{email}</span>.
      </p>
      <ul className="mt-4 space-y-1.5 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
        <li>Check spam if it is not in your inbox.</li>
        <li>The link expires in 24 hours.</li>
        <li>After verifying, you can sign in.</li>
      </ul>
      <Button
        variant="outline"
        className="mt-5 w-full"
        onClick={() => window.location.reload()}
      >
        Refresh
      </Button>
      <p className="mt-3 text-center text-sm text-muted-foreground">
        Already verified?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}

export default function VerifyEmailPendingPage() {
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
      <EmailVerificationPendingContent />
    </Suspense>
  );
}
