"use client";

import { useCallback, useRef, useState } from "react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { SecureImage } from "@/components/ui/secure-image";
import { Loader2, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";

interface StorageUploadOptions {
  folder?: string;
  accept?: string;
  onUploadComplete: (key: string, url: string) => void;
  onFileSelect?: (file: File) => void;
}

export function useStorageUpload({
  folder = "courses",
  accept = "image/*",
  onUploadComplete,
  onFileSelect,
}: StorageUploadOptions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const openFilePicker = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const uploadFile = useCallback(
    async (file: File) => {
      onFileSelect?.(file);
      setUploading(true);
      setProgress(0);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", folder);

        const { data } = await apiClient.post<{ url: string; key: string }>(
          "/files/storage/upload-url",
          formData,
          {
            headers: { "Content-Type": "multipart/form-data" },
            onUploadProgress: (progressEvent) => {
              if (progressEvent.total && progressEvent.total > 0) {
                setProgress(
                  Math.round((progressEvent.loaded * 100) / progressEvent.total),
                );
              }
            },
            timeout: 300000,
          },
        );

        setProgress(100);
        toast.success("Upload successful");
        onUploadComplete(data.key, data.url);
      } catch (error: unknown) {
        setProgress(0);
        toast.error(getApiError(error, "Upload failed").message);
      } finally {
        setUploading(false);
      }
    },
    [folder, onFileSelect, onUploadComplete],
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await uploadFile(file);
      } finally {
        e.target.value = "";
      }
    },
    [uploadFile],
  );

  return {
    inputRef,
    uploading,
    progress,
    openFilePicker,
    handleFileChange,
    uploadFile,
    accept,
  };
}

function ImagePreview({
  preview,
  storageKey,
  alt,
}: {
  preview?: string | null;
  storageKey?: string | null;
  alt: string;
}) {
  const src = preview || storageKey || "";
  if (preview?.startsWith("http") || preview?.startsWith("blob:")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={preview} alt={alt} className="h-full w-full object-cover" />
    );
  }
  return (
    <SecureImage src={src} alt={alt} className="h-full w-full object-cover" />
  );
}

interface FileUploadProps {
  onUploadComplete: (key: string, url: string) => void;
  label?: string;
  folder?: string;
  accept?: string;
  compact?: boolean;
  className?: string;
  onFileSelect?: (file: File) => void;
  /** When set with an image, shows preview with hover Replace / Remove. */
  preview?: string | null;
  value?: string | null;
  onRemove?: () => void;
  aspectClassName?: string;
}

export function FileUpload({
  onUploadComplete,
  onFileSelect,
  folder = "courses",
  accept = "image/*",
  label = "Upload File",
  className,
  compact = false,
  preview,
  value,
  onRemove,
  aspectClassName = "aspect-video",
}: FileUploadProps) {
  const {
    inputRef,
    uploading,
    progress,
    openFilePicker,
    handleFileChange,
    uploadFile,
  } = useStorageUpload({
    folder,
    accept,
    onUploadComplete,
    onFileSelect,
  });

  const [dragging, setDragging] = useState(false);
  const hasImage = Boolean(preview || value);
  const busy = uploading;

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
    if (file) void uploadFile(file);
  };

  if (compact) {
    return (
      <div className={cn("relative w-full", className)}>
        <div className="group relative flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-muted-foreground/40 bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground">
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            onChange={handleFileChange}
            disabled={uploading}
            className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          />
          {uploading ? (
            <>
              <Loader2 className="size-3.5 animate-spin text-primary" />
              <span className="font-medium">{progress}%</span>
            </>
          ) : (
            <>
              <UploadCloud className="size-3.5 transition-colors group-hover:text-primary" />
              <span className="font-medium">{label}</span>
            </>
          )}
        </div>
      </div>
    );
  }

  if (hasImage && onRemove) {
    return (
      <div className={cn("grid w-full items-center gap-1.5", className)}>
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={uploading}
          className="sr-only"
          aria-hidden
        />
        <div
          className={cn(
            "group relative w-full overflow-hidden rounded-lg border bg-muted focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
            dragging && "border-primary ring-2 ring-primary/40",
            aspectClassName,
          )}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <ImagePreview
            preview={preview}
            storageKey={value}
            alt="Uploaded image preview"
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
          {dragging && !uploading && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-primary/10">
              <span className="rounded-md bg-background/90 px-2.5 py-1 text-xs font-medium shadow-sm">
                Drop to replace
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn("grid w-full items-center gap-1.5", className)}>
      <div
        className={cn(
          "group relative w-full cursor-pointer rounded-lg border-2 border-dashed p-6 transition-colors",
          dragging
            ? "border-primary bg-primary/5"
            : "border-muted-foreground/25 hover:border-primary/50",
        )}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={uploading}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        />
        <div className="flex flex-col items-center justify-center space-y-2 text-center">
          {uploading ? (
            <div className="flex w-full flex-col items-center space-y-2">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <Progress value={progress} className="w-[60%]" />
              <span className="text-sm text-muted-foreground">{progress}%</span>
            </div>
          ) : (
            <>
              <UploadCloud className="h-8 w-8 text-muted-foreground transition-colors group-hover:text-primary" />
              <div className="space-y-1">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-xs text-muted-foreground">
                  Click or drag and drop
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
