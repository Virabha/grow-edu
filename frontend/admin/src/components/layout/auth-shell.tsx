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
        <aside className="hidden w-[min(40%,24rem)] flex-col justify-between border-r border-border bg-card p-8 lg:flex">
          {aside}
        </aside>
      ) : null}
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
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
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border px-[max(1.25rem,env(safe-area-inset-left))] py-3 pr-[max(1.25rem,env(safe-area-inset-right))]">
        <AuthBrand />
        <ModeToggle />
      </header>
      <AuthPanel>
        <div
          className={cn(
            "rounded-md border border-border bg-card p-5",
            className,
          )}
        >
          {children}
        </div>
      </AuthPanel>
    </div>
  );
}
