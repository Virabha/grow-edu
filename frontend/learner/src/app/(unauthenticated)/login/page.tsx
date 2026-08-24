"use client";

import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  ArrowUpRight,
  Laptop,
  Loader2,
  Smartphone,
  Tablet,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  deviceLimitFrom,
  useLogin,
  useSignOutOtherDeviceAndContinue,
  type DeviceLimitRefusal,
} from "@/lib/hooks/use-auth";
import { formatRelative } from "@/lib/format";
import { getApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const DEVICE_ICON = {
  desktop: Laptop,
  mobile: Smartphone,
  tablet: Tablet,
} as const;

export default function LoginPage() {
  const [showPass, setShowPass] = useState(false);
  const [deviceLimit, setDeviceLimit] = useState<DeviceLimitRefusal | null>(
    null,
  );
  const [chosen, setChosen] = useState<string[]>([]);
  const login = useLogin();
  const makeRoom = useSignOutOtherDeviceAndContinue();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginFormValues) => {
    try {
      await login.mutateAsync(data);
    } catch (err) {
      const refusal = deviceLimitFrom(err);
      if (refusal) {
        setDeviceLimit(refusal);
        setChosen([]);
        return;
      }
      const apiError = getApiError(
        err,
        "Login failed. Please check your credentials.",
      );
      toast.error(apiError.message);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<LoginFormValues>, { message });
      }
    }
  };

  const signOutChosen = (deviceIds: string[]) => {
    if (!deviceLimit) return;
    makeRoom.mutate(
      { evictionToken: deviceLimit.evictionToken, deviceIds },
      {
        onError: (err) => {
          const apiError = getApiError(
            err,
            "Could not sign those devices out. Sign in again.",
          );
          toast.error(apiError.message);
          setDeviceLimit(null);
          setChosen([]);
        },
      },
    );
  };

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="relative hidden w-1/2 overflow-hidden bg-foreground text-background lg:flex lg:flex-col lg:justify-between">
        <Image
          src="/images/landing/classroom-1.jpg"
          alt=""
          fill
          className="object-cover opacity-40"
          sizes="50vw"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-br from-foreground/85 via-foreground/65 to-foreground/35" />
        <div className="absolute inset-0 bg-primary/15 mix-blend-multiply" />

        <div className="relative flex items-center justify-between p-10">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={40}
              height={40}
              className="rounded-lg shadow-md"
            />
            <span className="font-display text-xl font-medium tracking-tight">
              grotutor
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-background/70 transition-colors hover:text-background"
          >
            ← Back to home
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="relative max-w-md p-10"
        >
          <p className="font-display text-xs italic tracking-wide text-background/70">
            — A note for newcomers
          </p>
          <h2 className="font-display mt-5 text-3xl font-medium leading-tight xl:text-4xl">
            Pick up <em className="text-primary">where you left off.</em>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-background/80">
            Your courses, notes, and progress are exactly as you left them. Sign
            in and keep building.
          </p>
        </motion.div>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-6 py-4 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="font-display text-lg font-medium">grotutor</span>
          </Link>
          <Link href="/" className="text-xs text-muted-foreground">
            ← Home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-sm"
          >
            {deviceLimit ? (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  One device too many
                </p>
                <h1 className="font-display mt-3 text-4xl font-medium leading-tight tracking-tight text-foreground">
                  Free up a spot.
                </h1>
                <p className="mt-3 text-sm text-muted-foreground">
                  You are signed in on {deviceLimit.limit}{" "}
                  {deviceLimit.limit === 1 ? "device" : "devices"}. Choose the
                  ones to sign out, then carry on here.
                </p>

                <ul className="mt-6 space-y-2">
                  {deviceLimit.devices.map((device) => {
                    const Icon = DEVICE_ICON[device.deviceType] ?? Laptop;
                    const picked = chosen.includes(device.deviceId);
                    return (
                      <li key={device.deviceId}>
                        <button
                          type="button"
                          aria-pressed={picked}
                          disabled={makeRoom.isPending}
                          onClick={() =>
                            setChosen((current) =>
                              current.includes(device.deviceId)
                                ? current.filter((id) => id !== device.deviceId)
                                : [...current, device.deviceId],
                            )
                          }
                          className={cn(
                            "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors disabled:opacity-50",
                            picked
                              ? "border-primary bg-primary/5"
                              : "border-border/60 hover:border-primary/40",
                          )}
                        >
                          <Icon className="size-5 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium text-foreground">
                              {device.browser} on {device.os}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              Last active {formatRelative(device.lastActiveAt)}
                              {device.ipAddress ? ` · ${device.ipAddress}` : ""}
                            </span>
                          </span>
                          <span
                            className={cn(
                              "shrink-0 text-xs font-medium",
                              picked ? "text-primary" : "text-muted-foreground",
                            )}
                          >
                            {picked ? "Will sign out" : "Keep"}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-6 space-y-3">
                  <Button
                    type="button"
                    disabled={chosen.length === 0 || makeRoom.isPending}
                    onClick={() => signOutChosen(chosen)}
                    className="group h-12 w-full gap-2 rounded-full bg-foreground font-medium text-background shadow-lg shadow-foreground/15 transition-all hover:bg-foreground/90"
                  >
                    {makeRoom.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Signing in…
                      </>
                    ) : (
                      <>
                        Sign out {chosen.length || ""} and continue
                        <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </Button>

                  <button
                    type="button"
                    disabled={makeRoom.isPending}
                    onClick={() =>
                      signOutChosen(
                        deviceLimit.devices.map((device) => device.deviceId),
                      )
                    }
                    className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                  >
                    Sign out of all of them instead
                  </button>

                  <button
                    type="button"
                    disabled={makeRoom.isPending}
                    onClick={() => {
                      setDeviceLimit(null);
                      setChosen([]);
                    }}
                    className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
                  >
                    Back to sign in
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Welcome back
                </p>
                <h1 className="font-display mt-3 text-4xl font-medium leading-tight tracking-tight text-foreground">
                  Sign in.
                </h1>
                <p className="mt-3 text-sm text-muted-foreground">
                  New to grotutor?{" "}
                  <Link
                    href="/register"
                    className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
                  >
                    Create an account
                  </Link>
                </p>

                <form
                  className="mt-8 space-y-5"
                  onSubmit={handleSubmit(onSubmit)}
                >
                  <div>
                    <label
                      htmlFor="login-email"
                      className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                    >
                      Email
                    </label>
                    <input
                      type="email"
                      id="login-email"
                      {...register("email")}
                      disabled={login.isPending}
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
                    <div className="mb-2 flex items-end justify-between">
                      <label
                        htmlFor="login-password"
                        className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                      >
                        Password
                      </label>
                      <Link
                        href="/forgot-password"
                        className="text-xs text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
                      >
                        Forgot?
                      </Link>
                    </div>
                    <div className="relative">
                      <input
                        type={showPass ? "text" : "password"}
                        id="login-password"
                        {...register("password")}
                        disabled={login.isPending}
                        placeholder="Your password"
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
                    disabled={login.isPending}
                    className="group h-12 w-full gap-2 rounded-full bg-foreground font-medium text-background shadow-lg shadow-foreground/15 transition-all hover:bg-foreground/90"
                  >
                    {login.isPending ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Signing in…
                      </>
                    ) : (
                      <>
                        Sign in
                        <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </>
                    )}
                  </Button>
                </form>
              </>
            )}

            <p className="mt-10 text-[11px] uppercase tracking-[0.16em] text-muted-foreground/70">
              Protected by industry-standard encryption.
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
