"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { pressClass } from "@/components/catalog/catalog-ui";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function CheckoutPreparing() {
  return (
    <div className="flex items-center gap-2 py-1 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      Setting up your payment…
    </div>
  );
}

export function CheckoutAlert({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-destructive">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-destructive/85">{body}</p>
        {children ? <div className="mt-3 flex flex-wrap gap-2">{children}</div> : null}
      </div>
    </div>
  );
}

export function CheckoutComplete({ slug }: { slug: string }) {
  return (
    <section className="rounded-md border border-border bg-card p-4">
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-foreground">
            Payment approved — you&apos;re enrolled
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Jump in and start with today&apos;s schedule.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button asChild className={cn("h-10 rounded-md", pressClass)}>
              <Link href={`/batches/${slug}`}>Open batch</Link>
            </Button>
            <Button asChild variant="outline" className="h-10 rounded-md">
              <Link href="/my-batches">My batches</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CheckoutReviewBanner() {
  return (
    <div className="mb-3 flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 font-mono text-[11px] text-amber-800 dark:text-amber-300">
      <Loader2 className="size-3.5 animate-spin" aria-hidden />
      Proof submitted — we&apos;ll enroll you once an admin reviews it.
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-12 w-full rounded-md" />
      <Skeleton className="h-48 w-full rounded-md" />
      <Skeleton className="h-32 w-full rounded-md" />
    </div>
  );
}
