"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { reorder, SortableHandle, useSortableIndex } from "../sortable-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useCreateBatchSubject,
  useDeleteBatchSubject,
  useUpdateBatchSubject,
} from "@/features/batches/hooks/use-batches";
import {
  useCreateLesson,
  useCurriculum,
  useDeleteLesson,
  useReorderLessons,
} from "../../hooks/use-courses";
import {
  LESSON_TYPE_LABELS,
  type CourseLesson,
  type CourseSubject,
  type LessonType,
} from "../../types";
import { ItemEditorSheet } from "./item-editor-sheet";
import { ItemTypePicker, LESSON_TYPE_ICONS } from "./item-type-picker";

interface CurriculumTreeProps {
  batchId: string;
  editable: boolean;
}

export function CurriculumTree({ batchId, editable }: CurriculumTreeProps) {
  const { data: sections = [], isLoading } = useCurriculum(batchId);
  const createSection = useCreateBatchSubject(batchId);
  const updateSection = useUpdateBatchSubject(batchId);
  const deleteSection = useDeleteBatchSubject(batchId);
  const createLesson = useCreateLesson(batchId);
  const deleteLesson = useDeleteLesson(batchId);
  const reorder = useReorderLessons(batchId);

  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<CourseLesson | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newSection, setNewSection] = useState("");
  const [pendingSectionDelete, setPendingSectionDelete] =
    useState<CourseSubject | null>(null);
  const [pendingItemDelete, setPendingItemDelete] =
    useState<CourseLesson | null>(null);

  const isOpen = useCallback(
    (subjectId: string) => open[subjectId] ?? true,
    [open],
  );

  const totals = useMemo(
    () => ({
      sections: sections.length,
      items: sections.reduce((sum, section) => sum + section.lessons.length, 0),
    }),
    [sections],
  );

  function addSection() {
    const name = newSection.trim();
    if (name.length === 0) return;
    createSection.mutate(
      { name, displayOrder: sections.length + 1 },
      { onSuccess: () => setNewSection("") },
    );
  }

  function addItem(section: CourseSubject, type: LessonType) {
    createLesson.mutate(
      {
        subjectId: section.subjectId,
        title: `New ${LESSON_TYPE_LABELS[type].toLowerCase()}`,
        type,
        order: section.lessons.length + 1,
      },
      {
        onSuccess: (created) => {
          setAddingTo(null);
          setEditing(created);
        },
      },
    );
  }

  function persistOrder(lessons: CourseLesson[]) {
    reorder.mutate({
      lessons: lessons.map((lesson, position) => ({
        lessonId: lesson.lessonId,
        order: position + 1,
      })),
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold">Curriculum</h2>
          <p className="text-xs text-muted-foreground">
            {totals.sections} section{totals.sections === 1 ? "" : "s"} ·{" "}
            {totals.items} item{totals.items === 1 ? "" : "s"}. Drag to reorder.
          </p>
        </div>
      </div>

      {sections.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Add a section, then drop lessons into it."
        />
      ) : (
        <div className="space-y-2">
          {sections.map((section) => (
            <div
              key={section.subjectId}
              className="overflow-hidden rounded-lg border border-border"
            >
              <div className="flex items-center gap-2 bg-muted/40 px-2 py-2">
                <button
                  type="button"
                  aria-label={
                    isOpen(section.subjectId)
                      ? `Collapse ${section.name}`
                      : `Expand ${section.name}`
                  }
                  onClick={() =>
                    setOpen((current) => ({
                      ...current,
                      [section.subjectId]: !isOpen(section.subjectId),
                    }))
                  }
                  className="rounded p-0.5 hover:bg-muted"
                >
                  {isOpen(section.subjectId) ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                </button>

                <Input
                  defaultValue={section.name}
                  disabled={!editable}
                  className="h-7 min-w-0 flex-1 border-transparent bg-transparent px-1 text-sm font-medium shadow-none focus-visible:border-input focus-visible:bg-background"
                  onBlur={(e) => {
                    const name = e.target.value.trim();
                    if (name && name !== section.name) {
                      updateSection.mutate({
                        subjectId: section.subjectId,
                        dto: { name },
                      });
                    }
                  }}
                />

                <span className="shrink-0 text-xs text-muted-foreground">
                  {section.lessons.length}
                </span>

                {editable && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Delete ${section.name}`}
                    onClick={() => setPendingSectionDelete(section)}
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                )}
              </div>

              {isOpen(section.subjectId) && (
                <div className="divide-y divide-border">
                  <SectionLessons
                    section={section}
                    editable={editable}
                    onEdit={setEditing}
                    onDelete={setPendingItemDelete}
                    onReorder={persistOrder}
                  />

                  {editable && (
                    <div className="p-2">
                      {addingTo === section.subjectId ? (
                        <div className="space-y-2">
                          <ItemTypePicker
                            onPick={(type) => addItem(section, type)}
                            disabled={createLesson.isLoading}
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setAddingTo(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setAddingTo(section.subjectId)}
                        >
                          <Plus className="mr-1.5 size-3.5" />
                          Add an item
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editable && (
        <div className="flex gap-2">
          <Input
            value={newSection}
            placeholder="New section name"
            className="h-9 max-w-sm"
            onChange={(e) => setNewSection(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addSection();
            }}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={newSection.trim().length === 0}
            onClick={addSection}
          >
            <Plus className="mr-1.5 size-3.5" />
            Add section
          </Button>
        </div>
      )}

      <ItemEditorSheet
        batchId={batchId}
        lesson={editing}
        editable={editable}
        onClose={() => setEditing(null)}
      />

      <ConfirmDialog
        open={pendingSectionDelete !== null}
        onOpenChange={(open) => !open && setPendingSectionDelete(null)}
        title={`Delete “${pendingSectionDelete?.name ?? ""}”?`}
        description="Its items go with it. Learners who already completed them keep their progress records."
        confirmText="Delete section"
        variant="destructive"
        onConfirm={() => {
          if (pendingSectionDelete) {
            deleteSection.mutate(pendingSectionDelete.subjectId);
          }
          setPendingSectionDelete(null);
        }}
      />

      <ConfirmDialog
        open={pendingItemDelete !== null}
        onOpenChange={(open) => !open && setPendingItemDelete(null)}
        title={`Delete “${pendingItemDelete?.title ?? ""}”?`}
        description="This removes the item from the curriculum."
        confirmText="Delete item"
        variant="destructive"
        onConfirm={() => {
          if (pendingItemDelete) {
            deleteLesson.mutate(pendingItemDelete.lessonId);
          }
          setPendingItemDelete(null);
        }}
      />
    </div>
  );
}

function SectionLessons({
  section,
  editable,
  onEdit,
  onDelete,
  onReorder,
}: {
  section: CourseSubject;
  editable: boolean;
  onEdit: (lesson: CourseLesson) => void;
  onDelete: (lesson: CourseLesson) => void;
  onReorder: (lessons: CourseLesson[]) => void;
}) {
  const sortable = useSortableIndex((from, to) => {
    onReorder(reorder(section.lessons, from, to));
  });

  return (
    <>
      {section.lessons.map((lesson, index) => {
        const Icon = LESSON_TYPE_ICONS[lesson.type];
        const incomplete = isIncomplete(lesson);
        return (
          <div
            key={lesson.lessonId}
            className={cn(
              "flex items-center gap-1.5 px-2 py-1.5 hover:bg-muted/40",
              sortable.over === index && "bg-primary/5",
            )}
            {...sortable.rowProps(index)}
          >
            <SortableHandle
              disabled={!editable}
              label={`Reorder ${lesson.title}`}
              className="size-7"
              {...sortable.handleProps(index)}
            />
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <button
              type="button"
              onClick={() => onEdit(lesson)}
              className="min-w-0 flex-1 truncate text-left text-xs hover:underline"
            >
              {lesson.title}
            </button>

            {lesson.isFreePreview && (
              <span className="shrink-0 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                Preview
              </span>
            )}
            {incomplete && (
              <span
                title="This item is missing something"
                className="flex shrink-0 items-center gap-1 text-[10px] text-amber-600"
              >
                <AlertCircle className="size-3" />
                Incomplete
              </span>
            )}

            {editable && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={`Delete ${lesson.title}`}
                onClick={() => onDelete(lesson)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            )}
          </div>
        );
      })}
    </>
  );
}

function isIncomplete(lesson: CourseLesson): boolean {
  switch (lesson.type) {
    case "VIDEO":
      return lesson.videoUrl === null;
    case "DOCUMENT":
      return lesson.documentFileKey === null;
    case "AUDIO":
      return lesson.audioUrl === null;
    case "QUIZ":
      return lesson.quizId === null;
    case "CODING":
      return lesson.problemId === null;
    case "ASSIGNMENT":
      return lesson.assignmentId === null;
    case "LIVE_SESSION":
      return lesson.sessionId === null;
    default:
      return false;
  }
}

