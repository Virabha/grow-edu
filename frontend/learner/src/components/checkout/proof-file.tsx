"use client";

import Image from "next/image";
import { Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ProofFileField({
  file,
  preview,
  error,
  disabled,
  onPick,
}: {
  file: File | null;
  preview: string | null;
  error: string | null;
  disabled?: boolean;
  onPick: (file: File | null) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="proof-upload"
          className={cn(
            "inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border bg-background px-3 text-sm font-medium text-foreground hover:bg-muted",
            error ? "border-destructive" : "border-border",
            disabled && "pointer-events-none opacity-50",
          )}
        >
          <Upload className="size-4" aria-hidden />
          {file ? "Change screenshot" : "Attach screenshot"}
          <input
            id="proof-upload"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            disabled={disabled}
            onChange={(e) => onPick(e.target.files?.[0] || null)}
          />
        </label>
        {file ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={disabled}
            onClick={() => onPick(null)}
            className="h-8 gap-1"
          >
            <X className="size-3.5" />
            Remove
          </Button>
        ) : null}
      </div>
      {file && !error ? (
        <p className="break-all font-mono text-[11px] text-muted-foreground">
          {file.name}
        </p>
      ) : null}
      {error ? <p className="text-[11px] text-destructive">{error}</p> : null}
      {!file && !error ? (
        <p className="text-[11px] text-muted-foreground">
          JPG, PNG, or WEBP up to 5 MB.
        </p>
      ) : null}
      <div className="relative mt-2 aspect-[4/3] w-full overflow-hidden rounded-md border border-dashed border-border bg-muted/40">
        {preview ? (
          <Image
            src={preview}
            alt="Payment proof preview"
            fill
            className="object-contain"
            unoptimized
          />
        ) : (
          <p className="grid h-full place-items-center px-4 text-center text-xs text-muted-foreground">
            Screenshot preview
          </p>
        )}
      </div>
    </div>
  );
}
