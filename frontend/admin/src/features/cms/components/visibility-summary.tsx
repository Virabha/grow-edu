"use client";

import { Badge } from "@/components/ui/badge";
import { Eye, EyeOff, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export function VisibilityBadge({ isActive }: { isActive: boolean }) {
  return isActive ? (
    <Badge className="gap-1 bg-emerald-600 hover:bg-emerald-600">
      <Eye className="h-3 w-3" />
      Live
    </Badge>
  ) : (
    <Badge
      variant="outline"
      className="gap-1 border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400"
    >
      <EyeOff className="h-3 w-3" />
      Hidden
    </Badge>
  );
}

export function VisibilitySummary({
  total,
  visible,
  noun,
  isLoading,
  className,
}: {
  total: number;
  visible: number;
  noun: string;
  isLoading?: boolean;
  className?: string;
}) {
  if (isLoading || total === 0) return null;

  const hidden = total - visible;
  const allHidden = visible === 0;

  return (
    <div
      className={cn(
        "flex items-center gap-2 rounded-2xl border px-3 py-2 text-sm",
        hidden === 0
          ? "border-border bg-muted/40 text-muted-foreground"
          : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300",
        className,
      )}
    >
      {hidden > 0 && <AlertTriangle className="h-4 w-4 shrink-0" />}
      <span>
        <strong className="font-semibold">
          {visible} of {total}
        </strong>{" "}
        {noun} visible on the public site.
        {allHidden
          ? " Nothing from this section is showing to visitors."
          : hidden > 0
            ? ` ${hidden} hidden.`
            : ""}
      </span>
    </div>
  );
}

export function rowIsHidden(isActive: boolean) {
  return isActive ? undefined : "opacity-60";
}
