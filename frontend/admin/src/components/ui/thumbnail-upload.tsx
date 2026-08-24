"use client";

import { ImageIcon, Loader2, Trash2, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { SecureImage } from "@/components/ui/secure-image";
import { useStorageUpload } from "@/components/ui/file-upload";
import { cn } from "@/lib/utils";

interface ThumbnailUploadProps {
  preview: string | null;
  storageKey?: string;
  onUploadComplete: (key: string, url: string) => void;
  onRemove: () => void;
  folder?: string;
  className?: string;
}

function ThumbnailPreview({
  preview,
  storageKey,
  alt,
}: {
  preview: string | null;
  storageKey?: string;
  alt: string;
}) {
  const src = preview ?? storageKey ?? "";

  if (preview?.startsWith("http") || preview?.startsWith("blob:")) {
    return (
      <img src={preview} alt={alt} className="h-full w-full object-cover" />
    );
  }

  return (
    <SecureImage src={src} alt={alt} className="h-full w-full object-cover" />
  );
}

export function ThumbnailUpload({
  preview,
  storageKey,
  onUploadComplete,
  onRemove,
  folder = "courses",
  className,
}: ThumbnailUploadProps) {
  const hasImage = Boolean(preview ?? storageKey);
  const { inputRef, uploading, progress, openFilePicker, handleFileChange, accept } =
    useStorageUpload({
      folder,
      onUploadComplete,
    });

  return (
    <div className={cn("w-full sm:max-w-[280px] sm:shrink-0", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        disabled={uploading}
        className="sr-only"
        aria-hidden
      />

      {hasImage ? (
        <div className="group relative aspect-video overflow-hidden rounded-lg border bg-muted shadow-sm focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
          <ThumbnailPreview
            preview={preview}
            storageKey={storageKey}
            alt="Course thumbnail preview"
          />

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
              >
                <UploadCloud className="mr-1.5 size-3.5" />
                Replace
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-9 text-xs text-destructive shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                onClick={onRemove}
              >
                <Trash2 className="mr-1.5 size-3.5" />
                Remove
              </Button>
            </div>
          )}

          {uploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/85 px-4">
              <Loader2 className="size-5 animate-spin text-primary" />
              <Progress value={progress} className="h-1.5 w-full max-w-[180px]" />
              <span className="text-xs font-medium text-muted-foreground">
                Uploading {progress}%
              </span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={openFilePicker}
          disabled={uploading}
          className={cn(
            "relative flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/20 px-4 text-center transition-colors",
            "hover:border-primary/50 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            uploading && "pointer-events-none",
          )}
        >
          {uploading ? (
            <>
              <Loader2 className="size-6 animate-spin text-primary" />
              <Progress value={progress} className="h-1.5 w-full max-w-[180px]" />
              <span className="text-xs font-medium text-muted-foreground">
                Uploading {progress}%
              </span>
            </>
          ) : (
            <>
              <div className="flex size-10 items-center justify-center rounded-full bg-background shadow-sm ring-1 ring-border/60">
                <ImageIcon className="size-5 text-muted-foreground" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-foreground">
                  Upload thumbnail
                </p>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  16:9 ratio recommended · JPG or PNG
                </p>
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}
