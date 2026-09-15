"use client";

import { useEffect } from "react";
import { ShieldX } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AuthCard } from "@/components/layout/auth-shell";
import { Button } from "@/components/ui/button";
import { dashboardForRole, staffHomeForRole } from "@/lib/auth/access";
import { useAuthStore } from "@/lib/store/auth-store";

export default function UnauthorizedPage() {
  const router = useRouter();
  const { user, isHydrated } = useAuthStore();
  const home = user ? staffHomeForRole(user.role) : undefined;

  useEffect(() => {
    if (!isHydrated || !home) return;
    router.replace(home);
  }, [home, isHydrated, router]);

  if (!isHydrated || home) {
    return null;
  }

  return (
    <AuthCard>
      <div className="mb-3 flex size-10 items-center justify-center rounded-md bg-destructive/10 text-destructive">
        <ShieldX className="size-5" />
      </div>
      <h1 className="text-xl font-semibold tracking-tight">Access denied</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        You do not have permission to open this page.
      </p>
      {user ? (
        <p className="mt-3 text-sm text-muted-foreground">
          Current role:{" "}
          <span className="font-semibold text-foreground">{user.role}</span>
        </p>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          Sign in to continue.
        </p>
      )}
      <div className="mt-5">
        {user ? (
          <Button asChild className="w-full">
            <Link href={dashboardForRole(user.role)}>Go to dashboard</Link>
          </Button>
        ) : (
          <Button asChild className="w-full">
            <Link href="/login">Go to sign in</Link>
          </Button>
        )}
      </div>
    </AuthCard>
  );
}
