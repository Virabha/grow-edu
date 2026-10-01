"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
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
      <PageSlip />
      <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
        This page didn&apos;t load
      </h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
        Something went wrong while showing this page. Trying again usually
        fixes it.
      </p>
      {error.digest ? (
        <p className="mt-3 font-mono text-[11px] text-muted-foreground/70">
          Reference: {error.digest}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Button onClick={retryFromScratch}>
          <RotateCcw />
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}

function PageSlip() {
  return (
    <svg
      viewBox="0 0 320 220"
      className="h-48 w-72"
      role="img"
      aria-label="A course card that slipped out of place"
    >
      <ellipse cx="160" cy="198" rx="78" ry="8" className="fill-primary/15" />
      <circle cx="168" cy="104" r="92" className="fill-primary/10" />
      <g transform="rotate(-7 160 96)">
        <rect x="86" y="28" width="148" height="112" rx="18" className="fill-primary" />
        <rect x="86" y="28" width="148" height="46" rx="18" fill="url(#slip-cover)" />
        <rect x="86" y="56" width="148" height="18" fill="url(#slip-cover)" />
        <rect x="102" y="92" width="88" height="8" rx="4" fill="white" fillOpacity="0.85" />
        <rect x="102" y="110" width="64" height="8" rx="4" fill="white" fillOpacity="0.45" />
      </g>
      <g transform="translate(118 156)">
        <rect width="124" height="34" rx="10" className="fill-card stroke-border" strokeWidth="1" />
        <rect x="10" y="9" width="52" height="6" rx="3" className="fill-foreground/80" />
        <rect x="10" y="19" width="34" height="5" rx="2.5" className="fill-muted-foreground/45" />
        <rect x="84" y="11" width="30" height="12" rx="6" className="fill-primary" />
      </g>
      <g transform="translate(214 16)">
        <circle cx="16" cy="16" r="16" className="fill-card" stroke="#1d4ed8" strokeWidth="1.5" />
        <path
          fill="#1d4ed8"
          d="M16 8V5l-4 4 4 4V10c2.2 0 4 1.8 4 4 0 .7-.2 1.4-.5 1.9l1.5 1.5A6 6 0 0 0 22 14c0-3.3-2.7-6-6-6z"
        />
      </g>
      <defs>
        <linearGradient id="slip-cover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e3a8a" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
    </svg>
  );
}
