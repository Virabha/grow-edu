"use client";

import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { Upload, X, Loader2, ImageIcon, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { uploadFile, type UploadType } from "@/lib/api/upload";

const ACCEPTED = "image/png,image/jpeg,image/webp,image/svg+xml,image/gif";
const MAX_BYTES = 5 * 1024 * 1024;

export interface ImageUploadFieldProps {
  value: string | null | undefined;
  onChange: (url: string) => void;
  uploadType?: UploadType;
  disabled?: boolean;
  className?: string;
  previewClassName?: string;
  placeholder?: string;
}

export function ImageUploadField({
  value,
  onChange,
  uploadType = "misc",
  disabled,
  className,
  previewClassName,
  placeholder = "https://… or upload a file",
}: ImageUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);

  const handleFile = React.useCallback(
    async (file: File) => {
      if (!file.type.startsWith("image/")) {
        toast.error("That file is not an image.");
        return;
      }
      if (file.size > MAX_BYTES) {
        toast.error("Images must be 5 MB or smaller.");
        return;
      }
      setUploading(true);
      try {
        const url = await uploadFile(file, uploadType);
        onChange(url);
        toast.success("Image uploaded");
      } catch {
        toast.error("Upload failed. Try again.");
      } finally {
        setUploading(false);
      }
    },
    [onChange, uploadType],
  );

  const busy = disabled || uploading;

  return (
    <div className={cn("space-y-2", className)}>
      <div
        onDragOver={(e) => {
          if (busy) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (busy) return;
          const file = e.dataTransfer.files?.[0];
          if (file) void handleFile(file);
        }}
        className={cn(
          "relative flex items-center gap-3 rounded-lg border border-dashed p-3 transition-colors",
          dragging ? "border-primary bg-primary/5" : "border-border",
          busy && "opacity-70",
        )}
      >
        <div
          className={cn(
            "relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted",
            previewClassName,
          )}
        >
          {value ? (
            <Image
              src={value}
              alt="Preview"
              fill
              className="object-contain"
              sizes="64px"
              unoptimized
            />
          ) : (
            <ImageIcon className="size-5 text-muted-foreground" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 size-3.5 animate-spin" />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="mr-2 size-3.5" />
                  {value ? "Replace" : "Upload"}
                </>
              )}
            </Button>
            {value && !uploading && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={() => onChange("")}
              >
                <X className="mr-1 size-3.5" />
                Remove
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Drag an image here, or paste a URL below. PNG, JPG, WebP or SVG up to 5 MB.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void handleFile(file);
          }}
        />
      </div>

      <div className="relative">
        <Link2 className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={busy}
          className="pl-8 font-mono text-xs"
        />
      </div>
    </div>
  );
}
