"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { explain } from "@/lib/api/explain";
import { useUpdateLesson } from "../../hooks/use-courses";
import {
  LESSON_TYPE_LABELS,
  type CourseLesson,
  type UpdateLessonPayload,
} from "../../types";
import { DripRuleFields } from "./drip-rule-fields";
import { ItemAttachments } from "./item-attachments";
import { VideoItemFields } from "./fields/video-item-fields";
import { DocumentItemFields } from "./fields/document-item-fields";
import { AudioItemFields } from "./fields/audio-item-fields";
import { ArticleItemFields } from "./fields/article-item-fields";
import { CodingItemFields } from "./fields/coding-item-fields";
import { QuizItemFields } from "./fields/quiz-item-fields";
import { AssignmentItemFields } from "./fields/assignment-item-fields";
import { LiveSessionItemFields } from "./fields/live-session-item-fields";

interface ItemEditorSheetProps {
  batchId: string;
  lesson: CourseLesson | null;
  editable: boolean;
  onClose: () => void;
}

const DEBOUNCE_MS = 800;

export function ItemEditorSheet({
  batchId,
  lesson,
  editable,
  onClose,
}: ItemEditorSheetProps) {
  const updateLesson = useUpdateLesson(batchId);
  const [draft, setDraft] = useState<CourseLesson | null>(lesson);
  const [saving, setSaving] = useState(false);

  useEffect(() => setDraft(lesson), [lesson]);

  const commit = useCallback(
    (patch: UpdateLessonPayload) => {
      if (!lesson || !editable) return;
      setSaving(true);
      updateLesson.mutate(
        { lessonId: lesson.lessonId, dto: patch },
        {
          onSuccess: (updated) => setDraft(updated),
          onError: (error: unknown) =>
            toast.error(explain(error, "Could not save this item")),
          onSettled: () => setSaving(false),
        },
      );
    },
    [lesson, editable, updateLesson],
  );

  const debounced = useDebouncedCommit(commit, DEBOUNCE_MS);

  const typeFields = useMemo(() => {
    if (!draft) return null;
    const shared = { batchId, lesson: draft, editable, commit };

    switch (draft.type) {
      case "VIDEO":
        return <VideoItemFields {...shared} />;
      case "RICH":
        return <ArticleItemFields {...shared} />;
      case "DOCUMENT":
        return <DocumentItemFields {...shared} />;
      case "AUDIO":
        return <AudioItemFields {...shared} />;
      case "QUIZ":
        return <QuizItemFields {...shared} />;
      case "CODING":
        return <CodingItemFields {...shared} />;
      case "ASSIGNMENT":
        return <AssignmentItemFields {...shared} />;
      case "LIVE_SESSION":
        return <LiveSessionItemFields {...shared} />;
      case "TEXT":
        return (
          <div className="space-y-1.5">
            <Label htmlFor="item-text" className="text-xs font-medium">
              Text
            </Label>
            <Textarea
              id="item-text"
              rows={6}
              defaultValue={draft.textContent ?? ""}
              disabled={!editable}
              onChange={(e) => debounced({ textContent: e.target.value })}
            />
          </div>
        );
      default:
        return null;
    }
  }, [draft, batchId, editable, commit, debounced]);

  return (
    <Sheet open={lesson !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-2xl"
        onInteractOutside={(event) => event.preventDefault()}
      >
        {draft && (
          <>
            <SheetHeader className="border-b border-border px-5 py-4">
              <SheetTitle className="flex items-center gap-2 text-base">
                {LESSON_TYPE_LABELS[draft.type]}
                {saving && (
                  <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    Saving
                  </span>
                )}
              </SheetTitle>
              <SheetDescription className="text-xs">
                Changes save as you make them.
              </SheetDescription>
            </SheetHeader>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              <div className="space-y-1.5">
                <Label htmlFor="item-title" className="text-xs font-medium">
                  Title<span className="ml-0.5 text-destructive">*</span>
                </Label>
                <Input
                  id="item-title"
                  defaultValue={draft.title}
                  disabled={!editable}
                  onChange={(e) => debounced({ title: e.target.value })}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="item-description"
                  className="text-xs font-medium"
                >
                  Description
                </Label>
                <Textarea
                  id="item-description"
                  rows={2}
                  defaultValue={draft.description ?? ""}
                  disabled={!editable}
                  placeholder="What a learner gets from this item."
                  onChange={(e) => debounced({ description: e.target.value })}
                />
              </div>

              <Separator />

              {typeFields}

              <Separator />

              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <Label className="text-xs font-medium">Free preview</Label>
                  <p className="text-xs text-muted-foreground">
                    Anyone can open this without enrolling.
                  </p>
                </div>
                <Switch
                  checked={draft.isFreePreview}
                  disabled={!editable}
                  onCheckedChange={(checked) =>
                    commit({ isFreePreview: checked })
                  }
                />
              </div>

              <Separator />

              <ItemAttachments
                batchId={batchId}
                lessonId={draft.lessonId}
                editable={editable}
              />

              <Separator />

              <DripRuleFields
                batchId={batchId}
                lessonId={draft.lessonId}
                editable={editable}
              />
            </div>

            <div className="border-t border-border px-5 py-3">
              <Button variant="outline" size="sm" onClick={onClose}>
                Done
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function useDebouncedCommit(
  commit: (patch: UpdateLessonPayload) => void,
  delay: number,
) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<UpdateLessonPayload>({});
  const latest = useRef(commit);

  latest.current = commit;

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return useCallback(
    (patch: UpdateLessonPayload) => {
      pending.current = { ...pending.current, ...patch };
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        const batched = pending.current;
        pending.current = {};
        latest.current(batched);
      }, delay);
    },
    [delay],
  );
}
