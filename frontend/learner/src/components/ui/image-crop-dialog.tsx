"use client";

import { useCallback, useEffect, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import CropperBase, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getCroppedImageFile } from "@/lib/crop-image";
import { cn } from "@/lib/utils";

const Cropper = CropperBase as unknown as ComponentType<{
  image?: string;
  crop: { x: number; y: number };
  zoom: number;
  aspect: number;
  onCropChange: (location: { x: number; y: number }) => void;
  onZoomChange?: (zoom: number) => void;
  onCropComplete?: (croppedArea: Area, croppedAreaPixels: Area) => void;
}>;

export function ImageCropDialog({
  open,
  imageSrc,
  fileName,
  aspect,
  onOpenChange,
  onConfirm,
  onUseOriginal,
}: {
  open: boolean;
  imageSrc: string | null;
  fileName: string;
  aspect: number;
  onOpenChange: (open: boolean) => void;
  onConfirm: (file: File) => void;
  onUseOriginal: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const onCropComplete = useCallback((_cropped: Area, croppedPixels: Area) => {
    setArea(croppedPixels);
  }, []);

  const applyCrop = async () => {
    if (!imageSrc || !area) return;
    setBusy(true);
    try {
      const file = await getCroppedImageFile(imageSrc, area, fileName);
      onConfirm(file);
      onOpenChange(false);
    } finally {
      setBusy(false);
    }
  };

  const dialog = (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setCrop({ x: 0, y: 0 });
          setZoom(1);
          setArea(null);
        }
        onOpenChange(next);
      }}
      className="max-w-2xl"
      label="Crop image"
    >
      <DialogHeader>
        <DialogTitle>Crop image</DialogTitle>
        <DialogDescription>
          Drag to reframe, then apply. You can also keep the original file.
        </DialogDescription>
      </DialogHeader>
      <DialogContent>
        <div className="relative h-[min(52vh,360px)] w-full overflow-hidden rounded-md bg-muted">
          {imageSrc ? (
            <Cropper
              image={imageSrc}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          ) : null}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="w-12 text-xs text-muted-foreground">Zoom</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className={cn(
              "h-1.5 w-full cursor-pointer appearance-none rounded-full bg-muted",
              "[&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4",
              "[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
              "[&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-sm",
              "[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4",
              "[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0",
              "[&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:shadow-sm",
            )}
            aria-label="Zoom"
          />
        </div>
      </DialogContent>
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => onOpenChange(false)}
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onClick={() => {
            onUseOriginal();
            onOpenChange(false);
          }}
        >
          Use original
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={busy || !area}
          onClick={() => void applyCrop()}
        >
          Apply crop
        </Button>
      </DialogFooter>
    </Dialog>
  );

  if (!mounted) return null;
  return createPortal(dialog, document.body);
}
