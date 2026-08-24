"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OFFLINE_CACHE_KEY } from "@/components/providers/query-provider";

export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error", error);
  }, [error]);

  function retryFromScratch(): void {
    try {
      window.localStorage.removeItem(OFFLINE_CACHE_KEY);
    } catch {
      // A browser that refuses storage still deserves the retry below.
    }
    reset();
  }

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mb-5 grid size-14 place-items-center rounded-full bg-destructive/10">
        <AlertTriangle className="size-7 text-destructive" />
      </div>
      <h1 className="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
        This page didn&apos;t load
      </h1>
      <p className="mt-3 max-w-md text-sm text-muted-foreground">
        Something went wrong while showing this page. Trying again usually
        fixes it.
      </p>
      {error.digest ? (
        <p className="mt-2 font-mono text-[11px] text-muted-foreground/70">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={retryFromScratch} className="h-10 rounded-full px-5">
          <RotateCcw className="size-3.5" />
          Try again
        </Button>
        <Button asChild variant="outline" className="h-10 rounded-full px-5">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
