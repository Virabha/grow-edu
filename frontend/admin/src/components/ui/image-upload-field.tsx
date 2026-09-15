"use client";

import * as React from "react";
import Image from "next/image";
import { toast } from "sonner";
import { UploadCloud, Trash2, Loader2, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  /** Applied only to the filled preview, never the empty dropzone. */
  previewClassName?: string;
}

export function ImageUploadField({
  value,
  onChange,
  uploadType = "misc",
  disabled,
  className,
  previewClassName,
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
  const hasImage = Boolean(value);

  const openFilePicker = () => {
    if (!busy) inputRef.current?.click();
  };

  const onDragOver = (e: React.DragEvent) => {
    if (busy) return;
    e.preventDefault();
    e.stopPropagation();
    setDragging(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (busy) return;
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void handleFile(file);
        }}
        disabled={busy}
        className="sr-only"
        aria-hidden
      />

      {hasImage ? (
        <div
          className={cn(
            "group relative overflow-hidden rounded-lg border bg-muted",
            "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
            dragging && "border-primary ring-2 ring-primary/40",
            previewClassName ?? "aspect-video w-full",
          )}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          {value!.startsWith("blob:") || value!.startsWith("data:") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value!}
              alt="Preview"
              className="absolute inset-0 h-full w-full object-contain"
            />
          ) : (
            <Image
              src={value!}
              alt="Preview"
              fill
              className="object-contain"
              sizes="(max-width: 768px) 100vw, 280px"
              unoptimized
            />
          )}

          {!uploading && (
            <div
              className={cn(
                "absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 pb-2.5 pt-10",
                "opacity-100 sm:opacity-0 sm:transition-opacity sm:duration-200",
                "sm:group-hover:opacity-100 sm:group-focus-within:opacity-100",
              )}
            >
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 text-xs shadow-sm"
                onClick={openFilePicker}
                disabled={disabled}
              >
                <UploadCloud className="mr-1.5 size-3.5" />
                Replace
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 text-xs text-destructive shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => onChange("")}
                disabled={disabled}
              >
                <Trash2 className="mr-1.5 size-3.5" />
                Remove
              </Button>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 px-4">
              <Loader2 className="size-5 animate-spin text-primary" />
              <span className="text-xs font-medium text-muted-foreground">
                Uploading…
              </span>
            </div>
          )}

          {dragging && !uploading && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-primary/10">
              <span className="rounded-md bg-background/90 px-2.5 py-1 text-xs font-medium shadow-sm">
                Drop to replace
              </span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={openFilePicker}
          disabled={busy}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={cn(
            "flex min-h-[140px] w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors",
            dragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/30 bg-muted/20",
            "hover:border-primary/50 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            busy && "pointer-events-none opacity-70",
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-primary" />
              <span className="text-xs font-medium text-muted-foreground">
                Uploading…
              </span>
            </>
          ) : (
            <>
              <div className="flex size-10 items-center justify-center rounded-full bg-background shadow-sm ring-1 ring-border/60">
                <ImageIcon className="size-5 text-muted-foreground" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Upload image
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  Click or drag and drop · PNG, JPG, WebP or SVG up to 5 MB
                </p>
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}
