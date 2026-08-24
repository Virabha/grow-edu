"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useVideoStatus, courseKeys } from "../hooks/use-courses";
import { readinessKeys } from "../hooks/use-course-readiness";
import {
  useVideoUploadStore,
  type LessonUploadSlice,
} from "../stores/video-upload-store";

type EncodingSlice = LessonUploadSlice & { phase: "encoding"; jobId: string };

function isEncodingEntry(
  entry: [string, LessonUploadSlice],
): entry is [string, EncodingSlice] {
  return entry[1].phase === "encoding" && typeof entry[1].jobId === "string";
}

interface EncodingJobMonitorProps {
  lessonId: string;
  jobId: string;
}

function EncodingJobMonitor({ lessonId, jobId }: EncodingJobMonitorProps) {
  const qc = useQueryClient();
  const setPhase = useVideoUploadStore((s) => s.setPhase);
  const { data: jobStatus } = useVideoStatus(jobId, true);

  useEffect(() => {
    if (!jobStatus) return;
    if (jobStatus.status === "COMPLETED") {
      setPhase(lessonId, "done");
      qc.invalidateQueries({ queryKey: courseKeys.curriculum(jobStatus.batchId) });
      qc.invalidateQueries({
        queryKey: readinessKeys.detail(jobStatus.batchId),
      });
      toast.success("Video encoded and ready");
    } else if (jobStatus.status === "FAILED") {
      setPhase(lessonId, "failed", jobStatus.errorMessage ?? undefined);
      toast.error(
        `Encoding failed: ${jobStatus.errorMessage ?? "unknown error"}`,
      );
    }
  }, [jobStatus, lessonId, setPhase, qc]);

  return null;
}

export function VideoEncodingMonitor() {
  const uploads = useVideoUploadStore((s) => s.uploads);
  const encoding = Object.entries(uploads).filter(isEncodingEntry);

  if (encoding.length === 0) return null;

  return (
    <>
      {encoding.map(([lessonId, slice]) => (
        <EncodingJobMonitor
          key={lessonId}
          lessonId={lessonId}
          jobId={slice.jobId}
        />
      ))}
    </>
  );
}
