"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthSplit({
  eyebrow,
  title,
  subtitle,
  extras,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  extras?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-border bg-card p-10 lg:flex">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_18%,rgba(29,78,216,0.46),transparent_38%),radial-gradient(circle_at_88%_82%,rgba(168,85,247,0.34),transparent_42%),linear-gradient(160deg,transparent_46%,rgba(6,182,212,0.16))]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -left-16 top-24 size-56 rounded-full bg-primary/25 blur-3xl"
        />
        <div className="relative z-[1] flex items-center justify-between">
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
          <Link
            href="/"
            className="font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            Home
          </Link>
        </div>
        <div className="relative z-[1] max-w-md">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-primary">
            {eyebrow}
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
          {extras}
        </div>
        <p className="relative z-[1] font-mono text-[11px] text-muted-foreground">
          grotutor control surface
        </p>
      </aside>

      <main className="relative flex w-full flex-col lg:w-1/2">
        <div className="flex items-center justify-between px-4 py-3 lg:hidden">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="grotutor"
              width={36}
              height={36}
              className="rounded-lg"
            />
            <span className="text-lg font-semibold">grotutor</span>
          </Link>
          <ThemeToggle compact />
        </div>
        <div className="relative flex min-h-0 flex-1 items-start justify-center overflow-y-auto px-4 py-6 sm:items-center sm:px-8 sm:py-12">
          <div className="absolute right-4 top-4 hidden lg:block">
            <ThemeToggle compact />
          </div>
          <div className="w-full max-w-sm">{children}</div>
        </div>
      </main>
    </div>
  );
}
