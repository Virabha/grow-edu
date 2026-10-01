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
      const uploaded = await uploadFileWithKey(file, "attachments");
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
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Label className="text-xs font-medium">Attachments</Label>
          <p className="text-xs text-muted-foreground">
            Slides, datasets, and starter files for this item.
          </p>
        </div>
        {editable && (
          <label>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.csv,.zip,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void add(file);
                e.target.value = "";
              }}
            />
            <Button
              asChild
              type="button"
              size="icon"
              variant="ghost"
              className="size-9 shrink-0"
              disabled={busy}
              aria-label="Attach a file"
              title="Attach a file"
            >
              <span>
                {busy ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <UploadCloud />
                )}
              </span>
            </Button>
          </label>
        )}
      </div>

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
                  className="size-9 shrink-0"
                  aria-label={`Remove ${attachment.title}`}
                  onClick={() => void remove(attachment.resourceId)}
                >
                  <Trash2 className="text-destructive" />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
