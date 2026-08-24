"use client";

import { VideoUploader } from "../../video-uploader";
import type { ItemFieldsProps } from "./shared";

export function VideoItemFields({ batchId, lesson, editable }: ItemFieldsProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Video</p>
      {editable ? (
        <VideoUploader
          batchId={batchId}
          lessonId={lesson.lessonId}
          lessonTitle={lesson.title}
          lesson={lesson}
        />
      ) : (
        <p className="text-xs text-muted-foreground">
          {lesson.videoUrl
            ? "A video is attached."
            : "No video has been uploaded yet."}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        You can keep editing while the upload and encoding finish.
      </p>
    </div>
  );
}
