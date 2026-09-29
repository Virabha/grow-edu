"use client";

import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { AuthSplit } from "@/components/auth/auth-split";
import { useAuthStore } from "@/lib/store/auth-store";
import {
  useRedeemJoinLink,
  useClaimJoinLink,
} from "@/features/corporate/hooks/use-join";
import { getApiError } from "@/lib/api/errors";
import { apiClient } from "@/lib/api/client";

const JOIN_LINK_NOT_FOUND = "JOIN_LINK_NOT_FOUND";
const JOIN_LINK_REVOKED = "JOIN_LINK_REVOKED";
const JOIN_LINK_EXPIRED = "JOIN_LINK_EXPIRED";
const SEAT_POOL_EXHAUSTED = "SEAT_POOL_EXHAUSTED";
const SEAT_ALREADY_CLAIMED = "SEAT_ALREADY_CLAIMED";
const CONTRACT_NOT_ACTIVE = "CONTRACT_NOT_ACTIVE";
const ACCOUNT_EXISTS = "ACCOUNT_EXISTS";

const ERROR_MESSAGES: Record<string, string> = {
  [JOIN_LINK_NOT_FOUND]:
    "This invite link is not recognised. Check the URL with your organisation's administrator.",
  [JOIN_LINK_REVOKED]:
    "This invite link has been withdrawn. Ask your organisation's administrator for the current one.",
  [JOIN_LINK_EXPIRED]:
    "This invite link has expired. Ask your organisation's administrator for a new one.",
  [SEAT_POOL_EXHAUSTED]:
    "All seats on this invite have been claimed. Contact your organisation's administrator.",
  [CONTRACT_NOT_ACTIVE]:
    "Your organisation's contract is not currently active. Contact your administrator.",
};

function getJoinErrorCode(err: unknown): string | null {
  const data = (err as { response?: { data?: { code?: unknown } } })?.response
    ?.data;
  return typeof data?.code === "string" ? data.code : null;
}

const claimSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128, "Password must not exceed 128 characters"),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
});

type ClaimFormValues = z.infer<typeof claimSchema>;

function resolveDestination(batchIds: string[]): string {
  return batchIds.length > 0 ? "/my-batches" : "/dashboard";
}

function InvalidInvite({ reason }: { reason: string }) {
  return (
    <AuthSplit
      eyebrow="Organisation invite"
      title="Your seat is waiting."
      subtitle="Join your organisation and get instant access to all assigned batches."
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
          <XCircle className="mt-0.5 size-5 shrink-0 text-destructive" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Invalid invite
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{reason}</p>
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Got the wrong link?{" "}
          <Link
            href="/"
            className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Go to grotutor
          </Link>
        </p>
      </motion.div>
    </AuthSplit>
  );
}

function SuccessView({ destination }: { destination: string }) {
  return (
    <AuthSplit
      eyebrow="Organisation invite"
      title="Your seat is waiting."
      subtitle="Join your organisation and get instant access to all assigned batches."
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-start gap-3 rounded-lg border border-signal/40 bg-signal/5 p-4">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-signal" />
          <div>
            <p className="text-sm font-medium text-foreground">Seat claimed!</p>
            <p className="mt-1 text-sm text-muted-foreground">
              You have been enrolled in your organisation&apos;s batches. Taking
              you there now…
            </p>
          </div>
        </div>
        <div className="mt-6">
          <Button asChild className="h-11 w-full rounded-lg font-semibold">
            <Link href={destination}>
              Go to my batches
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </motion.div>
    </AuthSplit>
  );
}

function AlreadyClaimedView() {
  return (
    <AuthSplit
      eyebrow="Organisation invite"
      title="Your seat is waiting."
      subtitle="Join your organisation and get instant access to all assigned batches."
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-start gap-3 rounded-lg border border-signal/40 bg-signal/5 p-4">
          <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-signal" />
          <div>
            <p className="text-sm font-medium text-foreground">
              Already joined
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              You already hold a seat in this organisation on grotutor.
            </p>
          </div>
        </div>
        <div className="mt-6">
          <Button asChild className="h-11 w-full rounded-lg font-semibold">
            <Link href="/my-batches">
              Go to my batches
              <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </motion.div>
    </AuthSplit>
  );
}

function SignedInView({ token }: { token: string }) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);
  const [destination, setDestination] = useState<string | null>(null);
  const redeem = useRedeemJoinLink();

  if (alreadyClaimed) return <AlreadyClaimedView />;
  if (destination) return <SuccessView destination={destination} />;

  const handleRedeem = async () => {
    setErrorMsg(null);
    try {
      const result = await redeem.mutateAsync(token);
      setDestination(resolveDestination(result.batchIds));
    } catch (err) {
      const code = getJoinErrorCode(err);
      if (code === SEAT_ALREADY_CLAIMED) {
        setAlreadyClaimed(true);
        return;
      }
      const specific = code ? ERROR_MESSAGES[code] : null;
      if (specific) {
        setErrorMsg(specific);
      } else {
        const apiError = getApiError(
          err,
          "Failed to claim your seat. Please try again.",
        );
        setErrorMsg(apiError.message);
        toast.error(apiError.message);
      }
    }
  };

  return (
    <AuthSplit
      eyebrow="Organisation invite"
      title="Your seat is waiting."
      subtitle="Join your organisation and get instant access to all assigned batches."
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Organisation invite
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          Claim your seat
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          You are signed in. Click below to accept this invite and join your
          organisation on grotutor.
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
          </div>
        )}

        <div className="mt-8">
          <Button
            type="button"
            disabled={redeem.isPending}
            onClick={handleRedeem}
            className="h-11 w-full rounded-lg font-semibold"
          >
            {redeem.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Claiming seat…
              </>
            ) : (
              <>
                <Building2 className="size-4" />
                Claim your seat
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </>
            )}
          </Button>
        </div>
      </motion.div>
    </AuthSplit>
  );
}

function CreateAccountView({ token }: { token: string }) {
  const router = useRouter();
  const { login } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [accountExistsEmail, setAccountExistsEmail] = useState<string | null>(
    null,
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const claim = useClaimJoinLink();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ClaimFormValues>({
    resolver: zodResolver(claimSchema),
    defaultValues: { email: "", password: "", firstName: "", lastName: "" },
  });

  const signinHref = `/login?redirect=${encodeURIComponent(`/join?token=${token}`)}`;

  const onSubmit = async (data: ClaimFormValues) => {
    setErrorMsg(null);
    setAccountExistsEmail(null);
    try {
      const result = await claim.mutateAsync({
        token,
        email: data.email,
        password: data.password,
        firstName: data.firstName || undefined,
        lastName: data.lastName || undefined,
      });

      try {
        const { data: authData } = await apiClient.post<{
          access_token: string;
          user: {
            id: string;
            email: string;
            firstName?: string;
            lastName?: string;
            role?: string;
          };
        }>("/auth/login", { email: data.email, password: data.password });
        login(authData.user, authData.access_token);
        router.push(resolveDestination(result.batchIds));
      } catch {
        toast.success(
          "Account created and seat claimed! Please sign in to continue.",
        );
        router.push(signinHref);
      }
    } catch (err) {
      const code = getJoinErrorCode(err);
      if (code === ACCOUNT_EXISTS) {
        setAccountExistsEmail(data.email);
        return;
      }
      const specific = code ? ERROR_MESSAGES[code] : null;
      if (specific) {
        setErrorMsg(specific);
      } else {
        const apiError = getApiError(
          err,
          "Could not create your account. Please try again.",
        );
        setErrorMsg(apiError.message);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          setError(field as FieldPath<ClaimFormValues>, { message });
        }
      }
    }
  };

  if (accountExistsEmail) {
    return (
      <AuthSplit
        eyebrow="Organisation invite"
        title="Your seat is waiting."
        subtitle="Join your organisation and get instant access to all assigned batches."
      >
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-4">
            <Building2 className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <p className="text-sm font-medium text-foreground">
                Account already exists
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                An account for{" "}
                <span className="font-medium text-foreground">
                  {accountExistsEmail}
                </span>{" "}
                already exists. Sign in with that account and the invite link
                will claim your seat automatically.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <Button asChild className="h-11 w-full rounded-lg font-semibold">
              <Link href={signinHref}>
                Sign in to claim your seat
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </Button>
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Wrong email?{" "}
            <button
              type="button"
              onClick={() => setAccountExistsEmail(null)}
              className="underline-offset-4 hover:text-foreground hover:underline"
            >
              Go back
            </button>
          </p>
        </motion.div>
      </AuthSplit>
    );
  }

  return (
    <AuthSplit
      eyebrow="Organisation invite"
      title="Your seat is waiting."
      subtitle="Join your organisation and get instant access to all assigned batches."
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
          Organisation invite
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          Create your account
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={signinHref}
            className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
          >
            Sign in to claim your seat
          </Link>
        </p>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <p className="text-sm text-muted-foreground">{errorMsg}</p>
          </div>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="join-first-name"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
              >
                First name
              </label>
              <input
                id="join-first-name"
                {...register("firstName")}
                disabled={claim.isPending}
                placeholder="Ada"
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
              />
              {errors.firstName && (
                <p className="mt-1.5 text-xs text-destructive">
                  {errors.firstName.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="join-last-name"
                className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
              >
                Last name
              </label>
              <input
                id="join-last-name"
                {...register("lastName")}
                disabled={claim.isPending}
                placeholder="Lovelace"
                className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
              />
              {errors.lastName && (
                <p className="mt-1.5 text-xs text-destructive">
                  {errors.lastName.message}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="join-email"
              className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
            >
              Email
            </label>
            <input
              type="email"
              id="join-email"
              {...register("email")}
              disabled={claim.isPending}
              placeholder="you@somewhere.com"
              className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
            />
            {errors.email && (
              <p className="mt-1.5 text-xs text-destructive">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="join-password"
              className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
            >
              Password
            </label>
            <div className="relative">
              <input
                type={showPass ? "text" : "password"}
                id="join-password"
                {...register("password")}
                disabled={claim.isPending}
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

          <Button
            type="submit"
            disabled={claim.isPending}
            className="h-11 w-full rounded-lg font-semibold"
          >
            {claim.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Creating account…
              </>
            ) : (
              <>
                Create account &amp; claim seat
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </>
            )}
          </Button>

          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            By signing up you agree to our{" "}
            <Link
              href="/terms"
              className="underline-offset-4 hover:text-primary hover:underline"
            >
              Terms
            </Link>{" "}
            &amp;{" "}
            <Link
              href="/privacy-policy"
              className="underline-offset-4 hover:text-primary hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </form>
      </motion.div>
    </AuthSplit>
  );
}

function JoinContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const { user, isHydrated } = useAuthStore();

  if (!isHydrated)
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    );

  if (!token)
    return (
      <InvalidInvite reason="No invite token was found in this link. Make sure you opened the full URL your administrator sent." />
    );

  if (token.length < 16 || token.length > 200)
    return (
      <InvalidInvite reason="This invite link does not look valid. Check it with your organisation's administrator." />
    );

  if (user) return <SignedInView token={token} />;

  return <CreateAccountView token={token} />;
}

export default function JoinPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <JoinContent />
    </Suspense>
  );
}
