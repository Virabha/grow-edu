"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { VideoIcon } from "lucide-react";
import { useCurriculum } from "../hooks/use-courses";
import { VideoUploader } from "./video-uploader";
import type { CourseLesson, LessonStatus } from "../types";

const STATUS_BADGE: Record<LessonStatus, string> = {
  DRAFT: "bg-zinc-500",
  PENDING_APPROVAL: "bg-amber-500",
  PROCESSING: "bg-blue-500",
  SCHEDULED: "bg-purple-500",
  READY: "bg-emerald-600",
};

const STATUS_LABELS: Record<LessonStatus, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending",
  PROCESSING: "Processing",
  SCHEDULED: "Scheduled",
  READY: "Ready",
};

function VideoLessonCard({
  lesson,
  batchId,
}: {
  lesson: CourseLesson;
  batchId: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-3">
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{lesson.title}</p>
          {lesson.videoUrl && (
            <p className="text-xs text-muted-foreground mt-0.5 truncate">
              {lesson.videoUrl}
            </p>
          )}
        </div>
        <Badge className={STATUS_BADGE[lesson.status]}>
          {STATUS_LABELS[lesson.status]}
        </Badge>
      </div>
      <VideoUploader
        batchId={batchId}
        lessonId={lesson.lessonId}
        lessonTitle={lesson.title}
      />
    </div>
  );
}

interface StepVideosProps {
  batchId: string;
  onPrev: () => void;
  onNext: () => void;
}

export function StepVideos({ batchId, onPrev, onNext }: StepVideosProps) {
  const { data: curriculum = [], isLoading } = useCurriculum(batchId);

  const videoLessons = curriculum.flatMap((section) =>
    section.lessons.filter((l) => l.type === "VIDEO"),
  );

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Upload video files for each VIDEO lesson. Files are transcoded by
        Bunny Stream — wait for the status to reach{" "}
        <span className="font-semibold text-emerald-600">Ready</span> before
        publishing.
      </p>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : videoLessons.length === 0 ? (
        <EmptyState
          icon={<VideoIcon className="h-10 w-10" />}
          title="No video lessons"
          description="Add VIDEO lessons in the Curriculum step, then come back to upload files."
        />
      ) : (
        <div className="space-y-3">
          {videoLessons.map((lesson) => (
            <VideoLessonCard
              key={lesson.lessonId}
              lesson={lesson}
              batchId={batchId}
            />
          ))}
        </div>
      )}

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onPrev}>
          Back
        </Button>
        <Button onClick={onNext}>Continue to pricing</Button>
      </div>
    </div>
  );
}
