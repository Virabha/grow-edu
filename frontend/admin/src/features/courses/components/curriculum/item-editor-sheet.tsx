"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, Clock, Loader2 } from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useSaveLessonQuietly } from "../../hooks/use-courses";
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
const RETRY_BACKOFF_MS = [2000, 5000, 10000];

type SaveState =
  | { kind: "clean" }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "saved" }
  | { kind: "retrying"; attempt: number }
  | { kind: "error"; message: string };

export function ItemEditorSheet({
  batchId,
  lesson,
  editable,
  onClose,
}: ItemEditorSheetProps) {
  const saveLesson = useSaveLessonQuietly(batchId);
  const [draft, setDraft] = useState<CourseLesson | null>(lesson);
  const [saveState, setSaveState] = useState<SaveState>({ kind: "clean" });

  useEffect(() => {
    setDraft(lesson);
    setSaveState({ kind: "clean" });
  }, [lesson]);

  const autosave = useLessonAutosave({
    lessonId: lesson?.lessonId ?? null,
    editable,
    save: saveLesson,
    onSaved: setDraft,
    onState: setSaveState,
  });

  const commit = autosave.commitNow;
  const debounced = autosave.commitDebounced;

  const closeAfterFlush = useCallback(() => {
    void autosave.flush().finally(onClose);
  }, [autosave, onClose]);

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
        return <ArticleItemFields {...shared} />;
      default:
        return null;
    }
  }, [draft, batchId, editable, commit, debounced]);

  return (
    <Sheet
      open={lesson !== null}
      onOpenChange={(open) => {
        if (!open) closeAfterFlush();
      }}
    >
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl"
        onInteractOutside={(event) => event.preventDefault()}
      >
        {draft && (
          <>
            <SheetHeader className="border-b border-border px-3 py-3 sm:px-5 sm:py-3.5">
              <SheetTitle className="flex flex-wrap items-center gap-2">
                {LESSON_TYPE_LABELS[draft.type]}
                {(saveState.kind === "saving" ||
                  saveState.kind === "retrying") && (
                  <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    {saveState.kind === "retrying"
                      ? `Retrying (attempt ${saveState.attempt})`
                      : "Saving"}
                  </span>
                )}
                {saveState.kind === "pending" && (
                  <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    <Clock className="size-3" />
                    Unsaved changes
                  </span>
                )}
                {saveState.kind === "saved" && (
                  <span className="flex items-center gap-1 text-xs font-normal text-muted-foreground">
                    <Check className="size-3 text-primary" />
                    Saved
                  </span>
                )}
              </SheetTitle>
              <SheetDescription className="text-pretty text-xs text-muted-foreground sm:text-sm">
                {saveState.kind === "error"
                  ? saveState.message
                  : "Saves as you type, and again when you leave a field."}
              </SheetDescription>
              {saveState.kind === "error" && (
                <div
                  role="alert"
                  className="mt-1 flex flex-wrap items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-2 py-1.5 text-xs text-destructive"
                >
                  <AlertTriangle className="size-3.5 shrink-0" />
                  Your last edits are not saved.
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto h-6 px-2 text-[11px]"
                    onClick={() => void autosave.flush()}
                  >
                    Try again
                  </Button>
                </div>
              )}
            </SheetHeader>

            <SheetBody className="min-w-0 space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="item-title" className="text-xs font-medium">
                  Title<span className="ml-0.5 text-destructive">*</span>
                </Label>
                <Input
                  id="item-title"
                  defaultValue={draft.title}
                  disabled={!editable}
                  className="h-9"
                  onChange={(e) => debounced({ title: e.target.value })}
                  onBlur={() => void autosave.flush()}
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
                  onBlur={() => void autosave.flush()}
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
            </SheetBody>

            <SheetFooter className="px-3 sm:px-5">
              <Button
                variant="outline"
                className="h-9 w-full"
                onClick={closeAfterFlush}
              >
                Done
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

interface LessonAutosaveOptions {
  lessonId: string | null;
  editable: boolean;
  save: (args: {
    lessonId: string;
    dto: UpdateLessonPayload;
  }) => Promise<CourseLesson>;
  onSaved: (lesson: CourseLesson) => void;
  onState: (state: SaveState) => void;
}

function useLessonAutosave({
  lessonId,
  editable,
  save,
  onSaved,
  onState,
}: LessonAutosaveOptions) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<UpdateLessonPayload>({});
  const inFlight = useRef(false);
  const attempt = useRef(0);
  const alive = useRef(true);
  const optionsRef = useRef({ lessonId, editable, save, onSaved, onState });

  optionsRef.current = { lessonId, editable, save, onSaved, onState };

  const publish = useCallback((state: SaveState) => {
    if (!alive.current) return;
    optionsRef.current.onState(state);
  }, []);

  const run = useCallback(async (): Promise<void> => {
    if (inFlight.current) return;

    const { lessonId: id, editable: canEdit, save: doSave } =
      optionsRef.current;
    if (id === null || !canEdit) return;

    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;

    pending.current = {};
    inFlight.current = true;
    publish({ kind: "saving" });

    try {
      const updated = await doSave({ lessonId: id, dto: patch });
      inFlight.current = false;
      attempt.current = 0;

      if (Object.keys(pending.current).length > 0) {
        publish({ kind: "pending" });
        await run();
        return;
      }

      if (alive.current) optionsRef.current.onSaved(updated);
      publish({ kind: "saved" });
    } catch (error) {
      inFlight.current = false;
      pending.current = { ...patch, ...pending.current };

      const api = getApiError(error, "Could not save this item");
      const code = api.statusCode;
      const retryable = code === null || code === 429 || code >= 500;

      if (!retryable) {
        publish({ kind: "error", message: api.message });
        return;
      }

      const delay = RETRY_BACKOFF_MS[attempt.current];
      if (delay === undefined) {
        publish({
          kind: "error",
          message:
            code === 429
              ? "We are saving too often for the server to keep up — your last edits are not saved yet."
              : api.message,
        });
        return;
      }

      attempt.current += 1;
      publish({ kind: "retrying", attempt: attempt.current });
      timer.current = setTimeout(() => void run(), delay);
    }
  }, [publish]);

  const queue = useCallback(
    (patch: UpdateLessonPayload) => {
      if (!optionsRef.current.editable) return;
      pending.current = { ...pending.current, ...patch };
      publish({ kind: "pending" });
    },
    [publish],
  );

  const commitDebounced = useCallback(
    (patch: UpdateLessonPayload) => {
      queue(patch);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void run(), DEBOUNCE_MS);
    },
    [queue, run],
  );

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    attempt.current = 0;
    await run();
  }, [run]);

  const commitNow = useCallback(
    (patch: UpdateLessonPayload) => {
      queue(patch);
      void flush();
    },
    [flush, queue],
  );

  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    alive.current = true;
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (Object.keys(pending.current).length > 0) {
        void runRef.current();
      }
      alive.current = false;
    };
  }, []);

  return { commitDebounced, commitNow, flush };
}
