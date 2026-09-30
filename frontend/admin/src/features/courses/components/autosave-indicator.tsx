"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  Clock,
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
  onRetry?: () => void;
  compact?: boolean;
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
  onRetry,
  compact = false,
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
          "flex flex-wrap items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs",
          className,
        )}
      >
        <AlertTriangle className="size-3.5 shrink-0 text-primary" />
        <span className="text-foreground">
          Someone else changed this course since you opened it.
        </span>
        <div className="flex w-full flex-col gap-1.5 sm:ml-auto sm:w-auto sm:flex-row sm:items-center">
          <Button size="sm" variant="outline" className="w-full sm:w-auto" onClick={onReload}>
            Reload
          </Button>
          <Button size="sm" variant="ghost" className="w-full sm:w-auto" onClick={onOverwrite}>
            Overwrite
          </Button>
        </div>
      </div>
    );
  }

  const iconClass = compact ? "size-3 shrink-0" : "size-3.5 shrink-0";

  return (
    <div
      className={cn(
        "flex flex-wrap items-center",
        compact ? "gap-x-1.5 gap-y-0.5" : "gap-x-3 gap-y-1",
        className,
      )}
    >
      <span
        aria-live="polite"
        className={cn(
          "flex items-center gap-1 text-muted-foreground",
          compact ? "text-[11px] leading-none" : "gap-1.5 text-xs",
        )}
      >
        {status.kind === "saving" && (
          <>
            <Loader2 className={cn(iconClass, "animate-spin")} />
            Saving…
          </>
        )}
        {status.kind === "saved" && (
          <>
            <Check className={cn(iconClass, "text-primary")} />
            Saved {agoLabel(status.at)}
          </>
        )}
        {status.kind === "pending" && (
          <>
            <Clock className={cn(iconClass, "text-muted-foreground")} />
            Unsaved changes
          </>
        )}
        {status.kind === "retrying" && (
          <>
            <RefreshCw className={cn(iconClass, "animate-spin text-primary")} />
            {status.rateLimited
              ? `Saving too fast — retrying (attempt ${status.attempt})`
              : `Retrying… (attempt ${status.attempt})`}
          </>
        )}
        {status.kind === "error" && (
          <span className="flex items-center gap-1 text-destructive">
            <AlertTriangle className={iconClass} />
            Not saved — {status.message}
          </span>
        )}
        {status.kind === "offline" && (
          <>
            <CloudOff className={cn(iconClass, "text-destructive")} />
            Offline — we&apos;ll save when you reconnect
          </>
        )}
        {status.kind === "readOnly" && (
          <>
            <Lock className={iconClass} />
            {status.reason}
          </>
        )}
        {status.kind === "idle" && (
          <>
            <Check className={cn(iconClass, "opacity-40")} />
            Up to date
          </>
        )}
      </span>

      {status.kind === "error" && onRetry && (
        <Button
          size="sm"
          variant="outline"
          className={compact ? "h-6 px-2 text-[11px]" : "h-7 px-2 text-xs"}
          onClick={onRetry}
        >
          Try again
        </Button>
      )}

      {heldBack.length > 0 && (
        <span
          role="status"
          className={cn(
            "flex items-center rounded-md bg-destructive/10 font-medium text-destructive",
            compact
              ? "gap-1 px-1.5 py-0.5 text-[10px] leading-none"
              : "gap-1.5 px-2 py-0.5 text-xs",
          )}
        >
          <AlertTriangle className={iconClass} />
          {heldBack.length === 1
            ? "1 field not saved"
            : `${heldBack.length} fields not saved`}
        </span>
      )}
    </div>
  );
}
