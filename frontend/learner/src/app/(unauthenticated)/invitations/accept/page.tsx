"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AuthSplit } from "@/components/auth/auth-split";
import { useAuthStore } from "@/lib/store/auth-store";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";

const DEAD_LINK_MESSAGE =
  "This invitation link is no longer valid. It may have expired, been withdrawn, or already been used. Ask whoever invited you for a fresh link.";

const MIN_TOKEN_LENGTH = 43;

const SIGN_IN_NOTE =
  "Sign in whenever you are ready and pick up from the first lesson.";

const EXTRA_STEP_NOTE =
  "Your account needs one more sign-in step. Sign in to finish and start learning.";

const OTHER_ACCOUNT_NOTE =
  "You are signed in as someone else, so we have not opened the batch here. Sign in with the invited address to start learning.";

function formatExpiry(value: string): string | null {
  const when = new Date(value);
  if (Number.isNaN(when.getTime())) return null;
  return when.toLocaleDateString(undefined, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

interface InvitationBrief {
  email: string;
  role: string;
  batchId: string;
  batchTitle: string;
  batchSlug: string;
  expiresAt: string;
  requiresPassword: boolean;
}

interface AcceptResult {
  status: "accepted";
  email: string;
  userId: string;
  batchId: string;
  batchTitle: string;
  batchSlug: string;
  accountCreated: boolean;
}

interface LoginResult {
  access_token?: string;
  secondFactorRequired?: boolean;
  user?: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    role?: string;
  };
}

const acceptSchema = z.object({
  password: z
    .string()
    .max(128, "Password must not exceed 128 characters")
    .refine((val) => val === "" || val.length >= 8, "At least 8 characters"),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
});

type AcceptFormValues = z.infer<typeof acceptSchema>;

const EYEBROW = "Course invitation";
const TITLE = "You have been invited.";
const SUBTITLE =
  "Set up your account and go straight to the course you were invited to.";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <AuthSplit eyebrow={EYEBROW} title={TITLE} subtitle={SUBTITLE}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        {children}
      </motion.div>
    </AuthSplit>
  );
}

function DeadLink({ reason }: { reason: string }) {
  return (
    <Shell>
      <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
        <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
        <div>
          <p className="text-sm font-medium text-foreground">
            This invitation cannot be used
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{reason}</p>
        </div>
      </div>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </Shell>
  );
}

function Accepted({
  batchTitle,
  learnHref,
  note,
}: {
  batchTitle: string;
  learnHref: string;
  note: string;
}) {
  return (
    <Shell>
      <div className="flex items-start gap-3 rounded-lg border border-signal/40 bg-signal/5 p-4">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-signal" />
        <div>
          <p className="text-sm font-medium text-foreground">
            You are enrolled in {batchTitle}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{note}</p>
        </div>
      </div>
      <div className="mt-6 space-y-2">
        <Button asChild className="h-11 w-full rounded-lg font-semibold">
          <Link href={learnHref}>
            Start learning
            <ArrowUpRight className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost" className="h-10 w-full rounded-lg">
          <Link href="/login">Sign in instead</Link>
        </Button>
      </div>
    </Shell>
  );
}

function Loading() {
  return (
    <Shell>
      <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-muted/30 p-6 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        Checking your invitation…
      </div>
    </Shell>
  );
}

function AcceptInvitation() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const sessionToken = useAuthStore((state) => state.token);
  const sessionEmail = useAuthStore((state) => state.user?.email ?? null);
  const token = searchParams.get("token") ?? "";

  const [brief, setBrief] = useState<InvitationBrief | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState<AcceptResult | null>(null);
  const [acceptedNote, setAcceptedNote] = useState(SIGN_IN_NOTE);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AcceptFormValues>({
    resolver: zodResolver(acceptSchema),
    defaultValues: { password: "", firstName: "", lastName: "" },
  });

  useEffect(() => {
    if (!token || token.length < MIN_TOKEN_LENGTH) {
      setLoadError(DEAD_LINK_MESSAGE);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    let active = true;
    apiClient
      .get<InvitationBrief>("/invitations/accept", {
        params: { token },
        signal: controller.signal,
      })
      .then(({ data }) => {
        if (active) setBrief(data);
      })
      .catch(() => {
        if (active) setLoadError(DEAD_LINK_MESSAGE);
      })
      .finally(() => window.clearTimeout(timer));
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [token]);

  if (loadError) return <DeadLink reason={loadError} />;
  if (accepted) {
    return (
      <Accepted
        batchTitle={accepted.batchTitle}
        learnHref={`/courses/${accepted.batchSlug}/learn`}
        note={acceptedNote}
      />
    );
  }
  if (!brief) return <Loading />;

  const needsPassword = brief.requiresPassword;

  const submit = async (values: AcceptFormValues) => {
    if (submitting || accepted) return;
    setSubmitError(null);
    setSubmitting(true);
    try {
      if (needsPassword && !values.password) {
        form.setError("password", { message: "At least 8 characters" });
        return;
      }
      const { data: result } = await apiClient.post<AcceptResult>(
        "/invitations/accept",
        {
          token,
          ...(needsPassword
            ? {
                password: values.password,
                firstName: values.firstName || undefined,
                lastName: values.lastName || undefined,
              }
            : {}),
        },
      );

      if (!needsPassword) {
        const sameAccount =
          sessionEmail !== null &&
          sessionEmail.toLowerCase() === result.email.toLowerCase();
        if (sessionToken && sameAccount) {
          router.push(`/courses/${result.batchSlug}/learn`);
          return;
        }
        setAcceptedNote(sessionToken ? OTHER_ACCOUNT_NOTE : SIGN_IN_NOTE);
        setAccepted(result);
        return;
      }

      try {
        const { data: auth } = await apiClient.post<LoginResult>(
          "/auth/login",
          { email: result.email, password: values.password },
        );
        if (auth.access_token && auth.user) {
          login(auth.user, auth.access_token);
          router.push(`/courses/${result.batchSlug}/learn`);
          return;
        }
        toast.success("Account created. Sign in to finish setting it up.");
        setAcceptedNote(EXTRA_STEP_NOTE);
        setAccepted(result);
      } catch {
        toast.success("Account created. Please sign in to continue.");
        setAcceptedNote(SIGN_IN_NOTE);
        setAccepted(result);
      }
    } catch (err) {
      setSubmitError(getApiError(err, DEAD_LINK_MESSAGE).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Shell>
      <div className="rounded-lg border border-border bg-muted/30 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Invited to join grotutor
        </p>
        <p className="mt-1 text-sm font-semibold text-foreground">
          {brief.batchTitle}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          For {brief.email}
          {brief.role && brief.role !== "LEARNER"
            ? ` · as ${brief.role.toLowerCase().replace(/_/g, " ")}`
            : ""}
        </p>
        {formatExpiry(brief.expiresAt) ? (
          <p className="mt-1 text-xs text-muted-foreground">
            This invitation expires on {formatExpiry(brief.expiresAt)}.
          </p>
        ) : null}
      </div>

      <form onSubmit={form.handleSubmit(submit)} className="mt-6 space-y-4">
        {needsPassword ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="firstName"
                  className="text-sm font-medium text-foreground"
                >
                  First name
                </label>
                <input
                  id="firstName"
                  autoComplete="given-name"
                  className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  {...form.register("firstName")}
                />
              </div>
              <div>
                <label
                  htmlFor="lastName"
                  className="text-sm font-medium text-foreground"
                >
                  Last name
                </label>
                <input
                  id="lastName"
                  autoComplete="family-name"
                  className="mt-1 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  {...form.register("lastName")}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="text-sm font-medium text-foreground"
              >
                Choose a password
              </label>
              <div className="relative mt-1">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  aria-invalid={form.formState.errors.password ? true : undefined}
                  aria-describedby={
                    form.formState.errors.password ? "password-error" : undefined
                  }
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  {...form.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {form.formState.errors.password ? (
                <p
                  id="password-error"
                  role="alert"
                  className="mt-1 text-xs text-destructive"
                >
                  {form.formState.errors.password.message}
                </p>
              ) : null}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            This address already has a grotutor account, so there is nothing to
            set up. Accept the invitation and you will be enrolled straight
            away.
          </p>
        )}

        {submitError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3"
          >
            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <p className="text-sm text-muted-foreground">{submitError}</p>
          </div>
        ) : null}

        <Button
          type="submit"
          disabled={submitting}
          className="h-11 w-full rounded-lg font-semibold"
        >
          {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
          {needsPassword ? "Create account and enrol" : "Accept and enrol"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </Shell>
  );
}

export default function AcceptInvitationPage() {
  return (
    <Suspense fallback={<Loading />}>
      <AcceptInvitation />
    </Suspense>
  );
}
