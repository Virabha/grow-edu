"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CloudOff,
  Loader2,
  Lock,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AutosaveStatus } from "../hooks/use-course-autosave";

interface AutosaveIndicatorProps {
  status: AutosaveStatus;
  heldBack: string[];
  onReload: () => void;
  onOverwrite: () => void;
  className?: string;
}

function agoLabel(at: number): string {
  const seconds = Math.floor((Date.now() - at) / 1000);
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  return `${Math.floor(minutes / 60)}h ago`;
}

export function AutosaveIndicator({
  status,
  heldBack,
  onReload,
  onOverwrite,
  className,
}: AutosaveIndicatorProps) {
  const [, forceRender] = useState(0);

  useEffect(() => {
    if (status.kind !== "saved") return;
    const id = setInterval(() => forceRender((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, [status.kind]);

  if (status.kind === "conflict") {
    return (
      <div
        role="alert"
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs",
          className,
        )}
      >
        <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
        <span className="text-amber-900 dark:text-amber-200">
          Someone else changed this course since you opened it.
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={onReload}>
            Reload
          </Button>
          <Button size="sm" variant="ghost" onClick={onOverwrite}>
            Overwrite
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn("flex flex-wrap items-center gap-x-3 gap-y-1", className)}
    >
      <span
        aria-live="polite"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        {status.kind === "saving" && (
          <>
            <Loader2 className="size-3.5 animate-spin" />
            Saving…
          </>
        )}
        {status.kind === "saved" && (
          <>
            <Check className="size-3.5 text-emerald-600" />
            Saved {agoLabel(status.at)}
          </>
        )}
        {status.kind === "retrying" && (
          <>
            <RefreshCw className="size-3.5 animate-spin text-amber-600" />
            Retrying… (attempt {status.attempt})
          </>
        )}
        {status.kind === "offline" && (
          <>
            <CloudOff className="size-3.5 text-amber-600" />
            Offline — we&apos;ll save when you reconnect
          </>
        )}
        {status.kind === "readOnly" && (
          <>
            <Lock className="size-3.5" />
            {status.reason}
          </>
        )}
        {status.kind === "idle" && (
          <>
            <Check className="size-3.5 opacity-40" />
            All changes saved
          </>
        )}
      </span>

      {heldBack.length > 0 && (
        <span
          role="status"
          className="flex items-center gap-1.5 rounded-md bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive"
        >
          <AlertTriangle className="size-3.5" />
          {heldBack.length === 1
            ? "1 field not saved"
            : `${heldBack.length} fields not saved`}
        </span>
      )}
    </div>
  );
}
