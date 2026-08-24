"use client";

import { useCallback, useEffect, useRef } from "react";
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
import { useVideoStatus, usePendingEncodingJobs } from "../hooks/use-courses";
import type { CourseLesson, VideoUploadCredential } from "../types";
import {
  useVideoUploadStore,
  registerUpload,
  abortUpload,
  clearUpload,
  DEFAULT_SLICE,
} from "../stores/video-upload-store";

interface VideoUploaderProps {
  batchId: string;
  lessonId: string;
  lessonTitle: string;
  lesson: CourseLesson;
}

export function VideoUploader({
  batchId,
  lessonId,
  lessonTitle,
  lesson,
}: VideoUploaderProps) {
  const slice = useVideoUploadStore(
    (s) => s.uploads[lessonId] ?? DEFAULT_SLICE,
  );
  const setPhase = useVideoUploadStore((s) => s.setPhase);
  const setProgress = useVideoUploadStore((s) => s.setProgress);
  const setJobId = useVideoUploadStore((s) => s.setJobId);
  const reset = useVideoUploadStore((s) => s.reset);

  const { phase, progress, jobId, errorMessage } = slice;

  const { data: pendingJobs } = usePendingEncodingJobs(batchId);

  useEffect(() => {
    if (phase !== "idle") return;
    if (lesson.status !== "PROCESSING") return;
    if (!pendingJobs) return;
    const job = pendingJobs.find(
      (j) => j.lessonId === lessonId && j.renditionKind === "VIDEO",
    );
    if (!job) return;
    setJobId(lessonId, job.jobId);
    setPhase(lessonId, "encoding");
  }, [pendingJobs, lesson.status, lessonId, phase, setJobId, setPhase]);

  const effectivePhase =
    phase !== "idle"
      ? phase
      : lesson.videoUrl
        ? "done"
        : lesson.status === "PROCESSING"
          ? "encoding"
          : "idle";

  const { data: jobStatus } = useVideoStatus(
    jobId,
    effectivePhase === "encoding",
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setPhase(lessonId, "uploading");
      setProgress(lessonId, 0);

      let cred: VideoUploadCredential;
      try {
        cred = await coursesApi.createVideoUpload({
          batchId,
          lessonId,
          title: lessonTitle,
        });
      } catch (err: unknown) {
        const msg = getApiError(err, "Could not initialise upload").message;
        setPhase(lessonId, "failed", msg);
        toast.error(msg);
        return;
      }

      const { videoId, tusUploadUrl, tusAuth } = cred;

      const upload = new tus.Upload(file, {
        endpoint: tusUploadUrl,
        metadata: {
          filename: file.name,
          filetype: file.type,
        },
        headers: {
          AuthorizationSignature: tusAuth.AuthorizationSignature,
          AuthorizationExpire: String(tusAuth.AuthorizationExpire),
          VideoId: tusAuth.VideoId,
          LibraryId: tusAuth.LibraryId,
        },
        chunkSize: 16 * 1024 * 1024,
        retryDelays: [0, 3000, 5000, 10000, 20000],
        onProgress: (bytesSent, bytesTotal) => {
          setProgress(lessonId, Math.round((bytesSent / bytesTotal) * 100));
        },
        onSuccess: () => {
          setJobId(lessonId, videoId);
          setPhase(lessonId, "encoding");
          clearUpload(lessonId);
        },
        onError: (err: unknown) => {
          const msg = getApiError(
            err,
            "Upload failed — please try again",
          ).message;
          setPhase(lessonId, "failed", msg);
          toast.error(msg);
          clearUpload(lessonId);
        },
      });

      abortUpload(lessonId);
      registerUpload(lessonId, upload);
      upload.start();
      e.target.value = "";
    },
    [batchId, lessonId, lessonTitle, setPhase, setProgress, setJobId],
  );

  const handleAbort = useCallback(() => {
    abortUpload(lessonId);
    setPhase(lessonId, "idle");
    setProgress(lessonId, 0);
  }, [lessonId, setPhase, setProgress]);

  const handleReset = useCallback(() => {
    reset(lessonId);
  }, [lessonId, reset]);

  const hiddenInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="video/*"
      className="hidden"
      onChange={handleFileChange}
    />
  );

  if (effectivePhase === "done") {
    return (
      <>
        {hiddenInput}
        <div className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-foreground">
          <CheckCircle2 className="size-4 shrink-0 text-primary" />
          <span className="font-medium">
            {lesson.videoUrl && phase === "idle"
              ? "Video attached"
              : "Video encoded and ready"}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-6 px-2 text-xs"
            onClick={
              lesson.videoUrl && phase === "idle"
                ? () => fileInputRef.current?.click()
                : handleReset
            }
          >
            Replace
          </Button>
        </div>
      </>
    );
  }

  if (effectivePhase === "failed") {
    return (
      <>
        {hiddenInput}
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <XCircle className="size-4 shrink-0" />
          <span className="font-medium">
            {errorMessage ?? "Upload or encoding failed"}
          </span>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-6 px-2 text-xs"
            onClick={handleReset}
          >
            Retry
          </Button>
        </div>
      </>
    );
  }

  if (effectivePhase === "encoding") {
    const encodingStatus = jobStatus?.status;
    const encodingProgress = jobStatus?.progress ?? 0;
    const isQueued = !encodingStatus || encodingStatus === "PENDING";

    return (
      <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span className="font-medium">
            {isQueued ? "Queued for encoding…" : "Encoding…"}
          </span>
          {!isQueued && (
            <Badge variant="outline" className="ml-auto text-xs">
              {encodingProgress}%
            </Badge>
          )}
        </div>
        {!isQueued && <Progress value={encodingProgress} className="h-1" />}
      </div>
    );
  }

  if (effectivePhase === "uploading") {
    return (
      <div className="space-y-1.5 rounded-lg border border-border bg-muted/40 px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <UploadCloud className="size-4 text-primary" />
          <span className="font-medium">Uploading…</span>
          <Badge variant="outline" className="ml-auto text-xs">
            {progress}%
          </Badge>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 px-2 text-xs text-destructive"
            onClick={handleAbort}
          >
            Cancel
          </Button>
        </div>
        <Progress value={progress} className="h-1" />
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
        className="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-muted-foreground/40 bg-background px-3 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
      >
        <UploadCloud className="size-3.5" />
        Upload video
      </label>
    </div>
  );
}
