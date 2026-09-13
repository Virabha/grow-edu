"use client";

import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import { motion } from "framer-motion";
import { Eye, EyeOff, ArrowUpRight, CheckCircle2, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useRegister } from "@/lib/hooks/use-auth";
import { getApiError } from "@/lib/api/errors";
import { ThemeToggle } from "@/components/theme-toggle";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128, "Password must not exceed 128 characters")
    .regex(/[A-Z]/, "Must include an uppercase letter")
    .regex(/[a-z]/, "Must include a lowercase letter")
    .regex(/[0-9]/, "Must include a number")
    .regex(/[@$!%*?&]/, "Must include a special character (@$!%*?&)"),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

const perks = [
  "Lifetime course access",
  "Verified certificates",
  "Live cohort doubt sessions",
  "7-day money-back guarantee",
];

export default function RegisterPage() {
  const [showPass, setShowPass] = useState(false);
  const registerUser = useRegister();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const onSubmit = async (data: RegisterFormValues) => {
    const nameParts = data.name.trim().split(/\s+/);
    const firstName = nameParts[0] ?? data.name.trim();
    const lastName = nameParts.slice(1).join(" ") || firstName;

    try {
      await registerUser.mutateAsync({
        firstName,
        lastName,
        email: data.email,
        password: data.password,
      });
      toast.success("Account created! Please sign in.");
    } catch (err) {
      const apiError = getApiError(err, "Registration failed. Please try again.");
      toast.error(apiError.message);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        setError(field as FieldPath<RegisterFormValues>, { message });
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
            Create your account
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight">
            Join a batch or start a coding test today.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            One account for batches, courses, and coding tests.
          </p>
          <ul className="mt-6 space-y-2">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-sm text-foreground">
                <CheckCircle2 className="size-4 shrink-0 text-signal" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-[11px] text-muted-foreground">grotutor control surface</p>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-4 py-3 lg:hidden">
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
          <ThemeToggle compact />
        </div>

        <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-6 sm:items-center sm:px-6 sm:py-12">
          <div className="absolute right-4 top-4 hidden lg:block">
            <ThemeToggle compact />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full max-w-sm"
          >
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Create an account
            </p>
            <h1 className="font-display mt-3 text-4xl font-medium leading-tight tracking-tight text-foreground">
              Let&apos;s begin.
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              Already a member?{" "}
              <Link
                href="/login"
                className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
              >
                Sign in
              </Link>
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit(onSubmit)}>
              <div>
                <label
                  htmlFor="register-name"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                >
                  Full name
                </label>
                <input
                  id="register-name"
                  {...register("name")}
                  disabled={registerUser.isPending}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-input bg-card px-4 py-3 text-sm outline-none transition-all placeholder:text-muted-foreground/55 focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-50"
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-destructive">
                    {errors.name.message}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="register-email"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                >
                  Email
                </label>
                <input
                  type="email"
                  id="register-email"
                  {...register("email")}
                  disabled={registerUser.isPending}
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
                  htmlFor="register-password"
                  className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    id="register-password"
                    {...register("password")}
                    disabled={registerUser.isPending}
                    placeholder="Min. 8 characters, with a letter & number"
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
                disabled={registerUser.isPending}
                className="h-11 w-full rounded-lg font-semibold"
              >
                {registerUser.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Creating
                    account…
                  </>
                ) : (
                  <>
                    Create account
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
        </div>
      </main>
    </div>
  );
}
