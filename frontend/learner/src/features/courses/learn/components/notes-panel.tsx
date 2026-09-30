"use client";

import { useState } from "react";
import { Loader2, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useLessonNote,
  useUpsertLessonNote,
  useDeleteLessonNote,
} from "@/lib/hooks/use-course-player";
import { learnerMessage } from "../lib/learn-helpers";
import { playerCardClass, playerEmptyClass } from "../lib/player-ui";

interface NotesPanelProps {
  batchId: string;
  lessonId: string;
}

export function NotesPanel({ batchId, lessonId }: NotesPanelProps) {
  const { data: note, isLoading } = useLessonNote(batchId, lessonId);
  const upsert = useUpsertLessonNote(batchId, lessonId);
  const del = useDeleteLessonNote(batchId, lessonId);
  const [draft, setDraft] = useState<string | null>(null);
  const currentBody = note?.body ?? "";
  const editing = draft !== null;

  const handleSave = async () => {
    if (draft === null) return;
    try {
      await upsert.mutateAsync(draft);
      setDraft(null);
      toast.success("Note saved");
    } catch (err) {
      toast.error(learnerMessage(err, "We could not save your note."));
    }
  };

  const handleDelete = async () => {
    try {
      await del.mutateAsync();
      setDraft(null);
      toast.success("Note deleted");
    } catch (err) {
      toast.error(learnerMessage(err, "We could not delete your note."));
    }
  };

  if (isLoading) {
    return (
      <div className="p-3.5 pt-3">
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3.5">
        {editing ? (
          <div className="space-y-2.5">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write your thoughts about this lesson..."
              className="min-h-[160px] resize-none text-sm"
              autoFocus
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={handleSave}
                disabled={upsert.isPending || draft.trim() === ""}
                className="h-8 flex-1 gap-1.5 rounded-full text-xs"
              >
                {upsert.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <PenLine className="size-3.5" />
                )}
                Save note
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDraft(null)}
                disabled={upsert.isPending}
                className="h-8 rounded-full"
              >
                Cancel
              </Button>
            </div>
          </div>
        ) : currentBody ? (
          <div className="space-y-2">
            <div className="flex justify-end gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => setDraft(currentBody)}
                aria-label="Edit note"
              >
                <PenLine className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-destructive/60 hover:text-destructive"
                onClick={handleDelete}
                disabled={del.isPending}
                aria-label="Delete note"
              >
                {del.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Trash2 className="size-3.5" />
                )}
              </Button>
            </div>
            <div className={`${playerCardClass} p-3.5`}>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground/85">
                {currentBody}
              </p>
            </div>
          </div>
        ) : (
          <div className={playerEmptyClass}>
            <PenLine className="size-5 text-primary" />
            <p className="mt-2.5 font-display text-sm font-medium">No note yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Capture key points while you learn.
            </p>
            <Button
              size="sm"
              onClick={() => setDraft("")}
              className="mt-3 h-8 rounded-full px-3 text-xs"
            >
              Add note
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
