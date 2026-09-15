"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ModeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

export function AuthBrand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <Image
        src="/logo.png"
        alt="grotutor"
        width={32}
        height={32}
        className="rounded-md"
        priority
      />
      <span className="text-sm font-semibold tracking-tight">
        grotutor / admin
      </span>
    </Link>
  );
}

function AuthAside() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(29,78,216,0.46),transparent_38%),radial-gradient(circle_at_88%_82%,rgba(168,85,247,0.34),transparent_42%),linear-gradient(160deg,transparent_46%,rgba(6,182,212,0.16))]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -left-16 top-24 size-56 rounded-full bg-primary/25 blur-3xl"
      />
      <div className="relative z-[1]">
        <AuthBrand />
      </div>
      <div className="relative z-[1] max-w-md">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
          Admin console
        </p>
        <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
          Run the campus from one desk.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Batches, billing, faculty, and content stay in one account.
        </p>
      </div>
      <p className="relative z-[1] font-mono text-[11px] text-muted-foreground">
        grotutor control surface
      </p>
    </>
  );
}

export function AuthShell({
  aside,
  children,
}: {
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-background">
      {aside ? (
        <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-border bg-card p-10 lg:flex">
          {aside}
        </aside>
      ) : null}
      <main
        className={cn(
          "relative flex min-h-0 flex-col",
          aside ? "w-full lg:w-1/2" : "flex-1",
        )}
      >
        {children}
      </main>
    </div>
  );
}

export function AuthPanel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-[max(1.25rem,env(safe-area-inset-left))] py-10 pr-[max(1.25rem,env(safe-area-inset-right))]",
        className,
      )}
    >
      <div className="my-auto w-full max-w-sm">{children}</div>
    </div>
  );
}

export function AuthCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <AuthShell aside={<AuthAside />}>
      <header className="flex items-center justify-between px-4 py-3 lg:hidden">
        <AuthBrand />
        <ModeToggle />
      </header>
      <div className="relative flex min-h-0 flex-1">
        <div className="absolute right-4 top-4 z-10 hidden lg:block">
          <ModeToggle />
        </div>
        <AuthPanel>
          <div className={className}>{children}</div>
        </AuthPanel>
      </div>
    </AuthShell>
  );
}
