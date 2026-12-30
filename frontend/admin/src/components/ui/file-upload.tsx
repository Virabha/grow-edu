"use client";

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { ImageCropDialog } from "@/components/ui/image-crop-dialog";
import { useStorageUpload } from "@/components/ui/use-storage-upload";
import { SecureImage } from "@/components/ui/secure-image";
import { ImageOff, Loader2, Trash2, UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

export { useStorageUpload } from "@/components/ui/use-storage-upload";

function ImagePreview({
  preview,
  storageKey,
  alt,
  kind,
}: {
  preview?: string | null;
  storageKey?: string | null;
  alt: string;
  kind: "image" | "video";
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [preview]);

  if (imgError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-muted">
        <ImageOff className="h-8 w-8 text-muted-foreground/40" />
      </div>
    );
  }

  if (kind === "video") {
    return (
      <video
        src={preview || storageKey || undefined}
        muted
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
        onError={() => setImgError(true)}
      />
    );
  }

  if (preview?.startsWith("http") || preview?.startsWith("blob:")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={preview}
        alt={alt}
        className="h-full w-full object-cover"
        onError={() => setImgError(true)}
      />
    );
  }

  const src = preview || storageKey || "";
  return (
    <SecureImage src={src} alt={alt} className="h-full w-full object-cover" />
  );
}

interface FileUploadProps {
  onUploadComplete: (key: string, url: string) => void;
  label?: string;
  folder?: string;
  accept?: string;
  maxBytes?: number;
  mediaKind?: "image" | "video";
  compact?: boolean;
  className?: string;
  onFileSelect?: (file: File) => void;
  preview?: string | null;
  value?: string | null;
  onRemove?: () => void;
  aspectClassName?: string;
  deferUpload?: boolean;
  cropAspect?: number;
  onPendingFile?: (file: File | null) => void;
  onReject?: (file: File, reason: string) => void;
}

export type FileUploadHandle = {
  flushUpload: () => Promise<{ key: string; url: string } | null>;
};

export const FileUpload = forwardRef<FileUploadHandle, FileUploadProps>(
  function FileUpload(
    {
      onUploadComplete,
      onFileSelect,
      folder = "courses",
      accept = "image/*",
      maxBytes,
      mediaKind = "image",
      label = "Upload File",
      className,
      compact = false,
      preview,
      value,
      onRemove,
      aspectClassName = "aspect-video",
      deferUpload = false,
      cropAspect,
      onPendingFile,
      onReject,
    },
    ref,
  ) {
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
      maxBytes,
      onUploadComplete,
      onFileSelect,
    });

    const [dragging, setDragging] = useState(false);
    const [localPreview, setLocalPreview] = useState<string | null>(null);
    const [rejection, setRejection] = useState<string | null>(null);
    const pendingRef = useRef<File | null>(null);
    const localUrlRef = useRef<string | null>(null);
    const cropUrlRef = useRef<string | null>(null);
    const [cropSrc, setCropSrc] = useState<string | null>(null);
    const [cropName, setCropName] = useState("image.jpg");
    const [cropOpen, setCropOpen] = useState(false);
    const originalPickRef = useRef<File | null>(null);

    const displayPreview = localPreview || preview;
    const hasImage = Boolean(displayPreview || value);
    const busy = uploading;
    const aspect = cropAspect ?? (aspectClassName.includes("21/9") ? 21 / 9 : 16 / 9);

    const revokeLocal = () => {
      if (localUrlRef.current) {
        URL.revokeObjectURL(localUrlRef.current);
        localUrlRef.current = null;
      }
    };

    const setPending = (file: File | null) => {
      revokeLocal();
      pendingRef.current = file;
      if (!file) {
        setLocalPreview(null);
        onPendingFile?.(null);
        return;
      }
      const url = URL.createObjectURL(file);
      localUrlRef.current = url;
      setLocalPreview(url);
      onPendingFile?.(file);
    };

    const applyChosenFile = (file: File) => {
      if (deferUpload) setPending(file);
      else void uploadFile(file).catch(() => {});
    };

    const takePickedFile = (file: File) => {
      const isImage = file.type.startsWith("image/");
      if (!isImage && (accept.startsWith("image/") || accept === "image/*")) {
        const reason = `${file.name} is not an image. Choose a PNG, JPG or WebP file.`;
        setRejection(reason);
        onReject?.(file, reason);
        return;
      }
      setRejection(null);
      const shouldCrop = isImage && (deferUpload || cropAspect != null);
      if (shouldCrop) {
        if (cropUrlRef.current) URL.revokeObjectURL(cropUrlRef.current);
        const src = URL.createObjectURL(file);
        cropUrlRef.current = src;
        originalPickRef.current = file;
        setCropName(file.name);
        setCropSrc(src);
        setCropOpen(true);
        return;
      }
      applyChosenFile(file);
    };

    useImperativeHandle(ref, () => ({
      flushUpload: async () => {
        const file = pendingRef.current;
        if (!file) return null;
        const data = await uploadFile(file);
        setPending(null);
        return data;
      },
    }));

    const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      takePickedFile(file);
    };

    const fileChangeHandler =
      deferUpload || cropAspect != null ? onInputChange : handleFileChange;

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
      if (file) takePickedFile(file);
    };

    const closeCrop = (open: boolean) => {
      setCropOpen(open);
      if (!open && cropUrlRef.current) {
        URL.revokeObjectURL(cropUrlRef.current);
        cropUrlRef.current = null;
        setCropSrc(null);
        originalPickRef.current = null;
      }
    };

    const cropDialog = (
      <ImageCropDialog
        open={cropOpen}
        imageSrc={cropSrc}
        fileName={cropName}
        aspect={aspect}
        onOpenChange={closeCrop}
        onConfirm={(file) => applyChosenFile(file)}
        onUseOriginal={() => {
          const original = originalPickRef.current;
          if (original) applyChosenFile(original);
        }}
      />
    );

    if (compact) {
      return (
        <div className={cn("relative w-full", className)}>
          <div className="group relative flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-muted-foreground/40 bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground">
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              onChange={fileChangeHandler}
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
          {rejection ? (
            <p className="text-xs text-destructive" role="alert">
              {rejection}
            </p>
          ) : null}
          {cropDialog}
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
            onChange={fileChangeHandler}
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
              preview={displayPreview}
              storageKey={value}
              alt="Uploaded image preview"
              kind={mediaKind}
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
                  onClick={() => {
                    setPending(null);
                    onRemove();
                  }}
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
          {rejection ? (
            <p className="text-xs text-destructive" role="alert">
              {rejection}
            </p>
          ) : null}
          {cropDialog}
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
            onChange={fileChangeHandler}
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
        {rejection ? (
          <p className="text-xs text-destructive" role="alert">
            {rejection}
          </p>
        ) : null}
        {cropDialog}
      </div>
    );
  },
);
