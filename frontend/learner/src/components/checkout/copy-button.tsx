"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard.writeText(value);
        toast.success(`${label} copied`);
      }}
      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground hover:border-primary hover:text-foreground"
      aria-label={`Copy ${label}`}
    >
      <Copy className="size-3" />
      Copy
    </button>
  );
}

export function DetailRow({
  label,
  value,
  copyable,
  mono,
}: {
  label: string;
  value: string;
  copyable?: boolean;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-border py-2 last:border-b-0">
      <span className="shrink-0 font-mono text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="flex min-w-0 items-center justify-end gap-2 text-right">
        <span
          className={cn(
            "break-all text-sm text-foreground",
            mono && "font-mono text-[13px]",
          )}
        >
          {value}
        </span>
        {copyable ? <CopyButton value={value} label={label} /> : null}
      </span>
    </div>
  );
}
