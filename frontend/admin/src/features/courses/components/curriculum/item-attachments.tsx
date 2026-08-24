"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { apiClient } from "@/lib/api/client";
import { uploadFileWithKey } from "@/lib/api/upload";
import { explain } from "@/lib/api/explain";

interface Attachment {
  resourceId: string;
  title: string;
  fileUrl: string;
}

interface ItemAttachmentsProps {
  batchId: string;
  lessonId: string;
  editable: boolean;
}

export function ItemAttachments({
  batchId,
  lessonId,
  editable,
}: ItemAttachmentsProps) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await apiClient.get<Attachment[]>(
        `/batches/${batchId}/resources`,
        { params: { attachedToLessonId: lessonId } },
      );
      setAttachments(data);
    } catch {
      setAttachments([]);
    }
  }, [batchId, lessonId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function add(file: File) {
    setBusy(true);
    try {
      const uploaded = await uploadFileWithKey(file, "documents");
      await apiClient.post(`/batches/${batchId}/resources`, {
        title: file.name.slice(0, 160),
        type: "REFERENCE",
        fileKey: uploaded.key,
        fileSize: file.size,
        attachedToLessonId: lessonId,
      });
      await refresh();
      toast.success("Attachment added");
    } catch (error) {
      toast.error(explain(error, "That file could not be attached"));
    } finally {
      setBusy(false);
    }
  }

  async function remove(resourceId: string) {
    try {
      await apiClient.delete(`/batches/${batchId}/resources/${resourceId}`);
      await refresh();
    } catch (error) {
      toast.error(explain(error, "Could not remove that attachment"));
    }
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">Attachments</Label>
      <p className="text-xs text-muted-foreground">
        Slides, datasets and starter files that belong with this item.
      </p>

      {attachments.length > 0 && (
        <ul className="space-y-1">
          {attachments.map((attachment) => (
            <li
              key={attachment.resourceId}
              className="flex items-center gap-2 rounded-md border border-border px-2 py-1.5"
            >
              <Paperclip className="size-3.5 shrink-0 text-muted-foreground" />
              <a
                href={attachment.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 truncate text-xs hover:underline"
              >
                {attachment.title}
              </a>
              {editable && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${attachment.title}`}
                  onClick={() => void remove(attachment.resourceId)}
                >
                  <Trash2 className="size-3.5 text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {editable && (
        <label>
          <input
            type="file"
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void add(file);
              e.target.value = "";
            }}
          />
          <Button asChild size="sm" variant="outline" disabled={busy}>
            <span>
              {busy ? (
                <Loader2 className="mr-1.5 size-3.5 animate-spin" />
              ) : (
                <UploadCloud className="mr-1.5 size-3.5" />
              )}
              Attach a file
            </span>
          </Button>
        </label>
      )}
    </div>
  );
}
