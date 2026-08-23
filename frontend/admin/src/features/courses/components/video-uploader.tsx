"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as tus from "tus-js-client";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  CheckCircle2,
  Loader2,
  UploadCloud,
  XCircle,
} from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import { coursesApi } from "../api/courses.api";
import { useVideoStatus } from "../hooks/use-courses";

interface VideoUploaderProps {
  batchId: string;
  lessonId: string;
  lessonTitle: string;
  onComplete?: () => void;
}

type Phase = "idle" | "uploading" | "encoding" | "done" | "failed";

export function VideoUploader({
  batchId,
  lessonId,
  lessonTitle,
  onComplete,
}: VideoUploaderProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [jobId, setJobId] = useState<string | null>(null);
  const uploadRef = useRef<tus.Upload | null>(null);

  const { data: jobStatus } = useVideoStatus(
    jobId,
    phase === "encoding",
  );

  useEffect(() => {
    if (!jobStatus) return;
    if (jobStatus.status === "COMPLETED") {
      setPhase("done");
      onComplete?.();
      toast.success("Video encoded successfully");
    } else if (jobStatus.status === "FAILED") {
      setPhase("failed");
      toast.error(`Encoding failed: ${jobStatus.errorMessage ?? "unknown error"}`);
    }
  }, [jobStatus, onComplete]);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setPhase("uploading");
      setUploadProgress(0);

      let cred;
      try {
        cred = await coursesApi.createVideoUpload({
          batchId,
          lessonId,
          title: lessonTitle,
        });
      } catch (err: unknown) {
        setPhase("failed");
        toast.error(getApiError(err, "Could not initialise upload").message);
        return;
      }

      const upload = new tus.Upload(file, {
        endpoint: cred.tusUploadUrl,
        metadata: {
          filename: file.name,
          filetype: file.type,
        },
        headers: {
          AuthorizationSignature: cred.tusAuth.AuthorizationSignature,
          AuthorizationExpire: String(cred.tusAuth.AuthorizationExpire),
          VideoId: cred.tusAuth.VideoId,
          LibraryId: cred.tusAuth.LibraryId,
        },
        chunkSize: 5 * 1024 * 1024,
        retryDelays: [0, 3000, 5000, 10000],
        onProgress: (bytesSent, bytesTotal) => {
          setUploadProgress(Math.round((bytesSent / bytesTotal) * 100));
        },
        onSuccess: () => {
          setJobId(cred.videoId);
          setPhase("encoding");
        },
        onError: (err: unknown) => {
          setPhase("failed");
          toast.error(
            getApiError(err, "Upload failed — please try again").message,
          );
        },
      });

      uploadRef.current = upload;
      upload.start();
      e.target.value = "";
    },
    [batchId, lessonId, lessonTitle],
  );

  const abort = useCallback(() => {
    uploadRef.current?.abort();
    setPhase("idle");
    setUploadProgress(0);
  }, []);

  const reset = useCallback(() => {
    setPhase("idle");
    setUploadProgress(0);
    setJobId(null);
  }, []);

  if (phase === "done") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-600">
        <CheckCircle2 className="size-4 shrink-0" />
        <span className="font-medium">Video encoded and ready</span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-6 px-2 text-xs"
          onClick={reset}
        >
          Replace
        </Button>
      </div>
    );
  }

  if (phase === "failed") {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
        <XCircle className="size-4 shrink-0" />
        <span className="font-medium">Upload or encoding failed</span>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto h-6 px-2 text-xs"
          onClick={reset}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (phase === "encoding") {
    const encodingProgress = jobStatus?.progress ?? 0;
    return (
      <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span className="font-medium">Encoding…</span>
          <Badge variant="outline" className="ml-auto text-xs">
            {encodingProgress}%
          </Badge>
        </div>
        <Progress value={encodingProgress} className="h-1" />
      </div>
    );
  }

  if (phase === "uploading") {
    return (
      <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <UploadCloud className="size-4 text-primary" />
          <span className="font-medium">Uploading…</span>
          <Badge variant="outline" className="ml-auto text-xs">
            {uploadProgress}%
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs text-destructive"
            onClick={abort}
          >
            Cancel
          </Button>
        </div>
        <Progress value={uploadProgress} className="h-1" />
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        id={`video-upload-${lessonId}`}
        type="file"
        accept="video/*"
        className="absolute inset-0 z-10 w-full cursor-pointer opacity-0"
        onChange={handleFileChange}
      />
      <label
        htmlFor={`video-upload-${lessonId}`}
        className="flex h-8 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-muted-foreground/40 bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
      >
        <UploadCloud className="size-3.5" />
        Upload video
      </label>
    </div>
  );
}
