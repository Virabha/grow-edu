"use client";

import { useCallback, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { CheckCircle2, Loader2, Trash2, UploadCloud, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { apiClient } from "@/lib/api/client";
import { getApiError } from "@/lib/api/errors";
import type { Batch } from "@/features/batches/types";
import type { VideoUploadCredential } from "../types";

type Phase = "idle" | "uploading" | "done" | "failed";

interface PromoVideoFieldProps {
  batch: Batch;
  editable: boolean;
  onCommit: (patch: Record<string, unknown>) => void;
}

export function PromoVideoField({
  batch,
  editable,
  onCommit,
}: PromoVideoFieldProps) {
  const [phase, setPhase] = useState<Phase>(
    batch.promoVideoId ? "done" : "idle",
  );
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uploadRef = useRef<tus.Upload | null>(null);

  const upload = useCallback(
    async (file: File) => {
      setPhase("uploading");
      setProgress(0);

      try {
        const { data: credential } = await apiClient.post<VideoUploadCredential>(
          "/video-encoding/promo-upload",
          { batchId: batch.batchId, title: `${batch.title} — promo` },
        );

        const resumable = new tus.Upload(file, {
          endpoint: credential.tusUploadUrl,
          retryDelays: [0, 3000, 5000, 10000, 20000],
          headers: {
            AuthorizationSignature: credential.tusAuth.AuthorizationSignature,
            AuthorizationExpire: String(credential.tusAuth.AuthorizationExpire),
            VideoId: credential.tusAuth.VideoId,
            LibraryId: credential.tusAuth.LibraryId,
          },
          metadata: { filetype: file.type, title: file.name },
          onProgress: (sent, total) => {
            setProgress(Math.round((sent / total) * 100));
          },
          onSuccess: () => {
            setPhase("done");
            onCommit({ promoVideoId: credential.videoId });
            toast.success("Promotional video uploaded");
          },
          onError: (error) => {
            setPhase("failed");
            toast.error(
              getApiError(error, "The promotional video upload failed").message,
            );
          },
        });

        uploadRef.current = resumable;
        resumable.start();
      } catch (error) {
        setPhase("failed");
        toast.error(
          getApiError(error, "Could not start the upload").message,
        );
      }
    },
    [batch.batchId, batch.title, onCommit],
  );

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">Promotional video</Label>

      <div className="rounded-lg border border-dashed border-border p-4">
        {phase === "done" && batch.promoVideoId ? (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate font-mono text-xs">
              {batch.promoVideoId}
            </span>
            {editable && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9 shrink-0"
                aria-label="Remove promotional video"
                onClick={() => {
                  setPhase("idle");
                  onCommit({ promoVideoId: "" });
                }}
              >
                <Trash2 className="text-destructive" />
              </Button>
            )}
          </div>
        ) : phase === "uploading" ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" />
              Uploading… {progress}%
            </div>
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground">
              Keep editing — this finishes in the background.
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 py-2 text-center">
            {phase === "failed" && (
              <span className="flex items-center gap-1.5 text-xs text-destructive">
                <XCircle className="size-3.5" />
                That upload failed. Try again.
              </span>
            )}
            <Button
              type="button"
              variant="outline"
              className="h-9"
              disabled={!editable}
              onClick={() => inputRef.current?.click()}
            >
              <UploadCloud />
              Upload a short preview
            </Button>
            <p className="text-xs text-muted-foreground">
              A short clip of you teaching works best.
            </p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void upload(file);
          event.target.value = "";
        }}
      />
    </div>
  );
}
