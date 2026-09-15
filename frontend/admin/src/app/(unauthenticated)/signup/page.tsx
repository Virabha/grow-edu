"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import type { FieldPath } from "react-hook-form";

import { AuthCard } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { useRegister } from "@/features/auth/hooks/use-auth";
import { getApiError } from "@/lib/api/errors";
import { dashboardForRole } from "@/lib/auth/access";
import { useAuthStore } from "@/lib/store/auth-store";

const signupSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please provide a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must not exceed 128 characters")
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/,
      "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
    ),
  fullName: z
    .string()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name is too long")
    .regex(/^[a-zA-Z\s]+$/, "Name can only contain letters and spaces"),
});

type SignupFormData = z.infer<typeof signupSchema>;

const fieldClass =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/55 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100";

const labelClass =
  "mb-1.5 block font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground";

export default function SignupPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const registerUser = useRegister();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignupFormData>({
    resolver: zodResolver(signupSchema),
  });

  useEffect(() => {
    if (user) {
      router.replace(dashboardForRole(user.role));
    }
  }, [user, router]);

  function handleFormSubmit(data: SignupFormData) {
    const [firstName, ...lastNameParts] = data.fullName.split(" ");
    const lastName = lastNameParts.join(" ");

    registerUser
      .mutateAsync({
        email: data.email,
        password: data.password,
        firstName,
        lastName,
      })
      .catch((err: unknown) => {
        const apiError = getApiError(
          err,
          "Registration failed. Please try again.",
        );
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          setError(field as FieldPath<SignupFormData>, {
            type: "server",
            message,
          });
        }
        if (Object.keys(apiError.fieldErrors).length === 0) {
          toast.error(apiError.message);
        }
      });
  }

  return (
    <AuthCard>
      <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
        Apply for access
      </p>
      <h1 className="mt-2 text-2xl font-semibold leading-tight tracking-tight">
        Create your account
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Already on the platform?{" "}
        <Link
          href="/login"
          className="font-medium text-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
      <form
        onSubmit={handleSubmit(handleFormSubmit)}
        className="mt-6 space-y-4"
        aria-label="Registration form"
      >
        <div>
          <Label htmlFor="fullName" className={labelClass}>
            Full name
          </Label>
          <input
            id="fullName"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className={fieldClass}
            {...register("fullName")}
            disabled={registerUser.isLoading}
          />
          {errors.fullName ? (
            <p className="mt-1.5 text-xs text-destructive" role="alert">
              {errors.fullName.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="email" className={labelClass}>
            Email
          </Label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@somewhere.com"
            className={fieldClass}
            {...register("email")}
            disabled={registerUser.isLoading}
          />
          {errors.email ? (
            <p className="mt-1.5 text-xs text-destructive" role="alert">
              {errors.email.message}
            </p>
          ) : null}
        </div>
        <div>
          <Label htmlFor="password" className={labelClass}>
            Password
          </Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            placeholder="Min. 8 characters"
            className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground"
            {...register("password")}
            disabled={registerUser.isLoading}
          />
          {errors.password ? (
            <p className="mt-1.5 text-xs text-destructive" role="alert">
              {errors.password.message}
            </p>
          ) : (
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              Must include uppercase, lowercase, number and special character
              (@$!%*?&).
            </p>
          )}
        </div>
        <Button type="submit" disabled={registerUser.isLoading} className="w-full gap-2">
          {registerUser.isLoading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Creating account…
            </>
          ) : (
            "Apply"
          )}
        </Button>
      </form>
    </AuthCard>
  );
}
