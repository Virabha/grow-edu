"use client";

import { useState } from "react";
import { Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadFile } from "@/lib/api/upload";
import { getApiError } from "@/lib/api/errors";
import type { ItemFieldsProps } from "./shared";

export function AudioItemFields({ lesson, editable, commit }: ItemFieldsProps) {
  const [busy, setBusy] = useState(false);

  async function pick(file: File) {
    setBusy(true);
    try {
      const url = await uploadFile(file, "course-audio");
      commit({ audioUrl: url });
      toast.success("Audio uploaded");
    } catch (error) {
      toast.error(getApiError(error, "That audio could not be uploaded").message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Audio</p>
      {lesson.audioUrl ? (
        <audio controls src={lesson.audioUrl} className="w-full" />
      ) : (
        <p className="text-xs text-muted-foreground">Nothing uploaded yet.</p>
      )}
      <label>
        <input
          type="file"
          accept="audio/*"
          className="hidden"
          disabled={!editable || busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void pick(file);
            e.target.value = "";
          }}
        />
        <Button asChild size="sm" variant="outline" disabled={!editable || busy}>
          <span>
            {busy ? (
              <Loader2 className="mr-1.5 size-3.5 animate-spin" />
            ) : (
              <UploadCloud className="mr-1.5 size-3.5" />
            )}
            {lesson.audioUrl ? "Replace audio" : "Upload audio"}
          </span>
        </Button>
      </label>
    </div>
  );
}
