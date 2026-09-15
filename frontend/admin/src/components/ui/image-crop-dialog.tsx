"use client";

import { useCallback, useState, type ComponentType } from "react";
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
import { Slider } from "@/components/ui/slider";
import { getCroppedImageFile } from "@/lib/crop-image";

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
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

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

  return (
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
    >
      <DialogContent
        overlayClassName="z-[80]"
        className="z-[80] max-w-2xl gap-3 sm:max-w-2xl"
      >
        <DialogHeader>
          <DialogTitle>Crop image</DialogTitle>
          <DialogDescription>
            Drag to reframe, then apply. You can also keep the original file.
          </DialogDescription>
        </DialogHeader>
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
        <div className="flex items-center gap-3">
          <span className="w-12 text-xs text-muted-foreground">Zoom</span>
          <Slider
            min={1}
            max={3}
            step={0.05}
            value={[zoom]}
            onValueChange={(values) => {
              const next = values[0];
              if (next != null) setZoom(next);
            }}
          />
        </div>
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
          <Button type="button" size="sm" disabled={busy || !area} onClick={() => void applyCrop()}>
            Apply crop
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
