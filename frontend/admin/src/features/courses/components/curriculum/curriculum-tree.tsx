"use client";

import { useCallback, useMemo, useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Copy,
  Plus,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { reorder, SortableHandle, useSortableIndex } from "../sortable-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  useDuplicateLesson,
  useReorderLessons,
  useReorderSubjects,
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
  const reorderLessons = useReorderLessons(batchId);
  const reorderSubjects = useReorderSubjects(batchId);
  const duplicateLesson = useDuplicateLesson(batchId);

  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [editing, setEditing] = useState<CourseLesson | null>(null);
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [pendingSectionDelete, setPendingSectionDelete] =
    useState<CourseSubject | null>(null);
  const [pendingItemDelete, setPendingItemDelete] =
    useState<CourseLesson | null>(null);

  const sectionSortable = useSortableIndex((from, to) => {
    const reordered = reorder(sections, from, to);
    reorderSubjects.mutate({
      subjects: reordered.map((s, i) => ({
        subjectId: s.subjectId,
        displayOrder: i + 1,
      })),
    });
  });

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
    createSection.mutate({
      name: `New section ${sections.length + 1}`,
      displayOrder: sections.length + 1,
    });
  }

  function addItem(section: CourseSubject, type: LessonType) {
    setAddingTo(null);
    createLesson.mutate(
      {
        subjectId: section.subjectId,
        title: `New ${LESSON_TYPE_LABELS[type].toLowerCase()}`,
        type,
        order: section.lessons.length + 1,
      },
      {
        onSuccess: (created) => {
          setEditing(created);
        },
      },
    );
  }

  function persistOrder(lessons: CourseLesson[]) {
    reorderLessons.mutate({
      lessons: lessons.map((lesson, position) => ({
        lessonId: lesson.lessonId,
        order: position + 1,
      })),
    });
  }

  function handleCrossSectionMove(
    sourceSectionId: string,
    sourceLessonIndex: number,
    targetSectionId: string,
    targetIndex: number,
  ) {
    const sourceSection = sections.find((s) => s.subjectId === sourceSectionId);
    const targetSection = sections.find((s) => s.subjectId === targetSectionId);
    if (!sourceSection || !targetSection) return;

    const movedLesson = sourceSection.lessons[sourceLessonIndex];
    if (movedLesson === undefined) return;

    const newSourceLessons = sourceSection.lessons.filter(
      (_, i) => i !== sourceLessonIndex,
    );
    const newTargetLessons = [...targetSection.lessons];
    newTargetLessons.splice(targetIndex, 0, movedLesson);

    reorderLessons.mutate({
      lessons: [
        ...newSourceLessons.map((l, i) => ({ lessonId: l.lessonId, order: i + 1 })),
        ...newTargetLessons.map((l, i) => ({
          lessonId: l.lessonId,
          order: i + 1,
          subjectId:
            l.lessonId === movedLesson.lessonId ? targetSectionId : undefined,
        })),
      ],
    });
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-medium tracking-tight text-foreground">
            Curriculum
          </h2>
          <p className="text-xs text-muted-foreground">
            {totals.sections} section{totals.sections === 1 ? "" : "s"} ·{" "}
            {totals.items} item{totals.items === 1 ? "" : "s"}. Drag to reorder.
          </p>
        </div>
        {editable && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className="size-9 shrink-0"
            aria-label="Add section"
            title="Add section"
            disabled={createSection.isLoading}
            onClick={addSection}
          >
            <Plus />
          </Button>
        )}
      </div>

      {sections.length === 0 ? (
        <EmptyState
          title="No sections yet"
          description="Use + to add a section, then drop lessons into it."
        />
      ) : (
        <div className="space-y-2">
          {sections.map((section, sectionIndex) => (
            <div
              key={section.subjectId}
              className={cn(
                "overflow-hidden rounded-lg border border-border transition-opacity",
                sectionSortable.itemClassName(sectionIndex),
              )}
            >
              <div
                className="flex flex-wrap items-center gap-1 bg-muted/40 px-1.5 py-1.5 sm:px-2"
                {...sectionSortable.rowProps(sectionIndex)}
              >
                {editable && (
                  <SortableHandle
                    disabled={!editable}
                    label={`Reorder ${section.name}`}
                    className="size-9"
                    {...sectionSortable.handleProps(sectionIndex)}
                  />
                )}

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-9"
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
                >
                  {isOpen(section.subjectId) ? (
                    <ChevronDown />
                  ) : (
                    <ChevronRight />
                  )}
                </Button>

                <Input
                  defaultValue={section.name}
                  disabled={!editable}
                  className="h-9 min-w-0 flex-1 border-transparent bg-transparent px-1 text-sm font-medium shadow-none focus-visible:border-input focus-visible:bg-background"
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
                  <Popover
                    open={addingTo === section.subjectId}
                    onOpenChange={(next) =>
                      setAddingTo(next ? section.subjectId : null)
                    }
                  >
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        className="size-9"
                        aria-label="Add an item"
                        title="Add an item"
                        disabled={createLesson.isLoading}
                      >
                        <Plus />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-64 p-1">
                      <ItemTypePicker
                        onPick={(type) => addItem(section, type)}
                        disabled={createLesson.isLoading}
                      />
                    </PopoverContent>
                  </Popover>
                )}

                {editable && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="size-9"
                    aria-label={`Delete ${section.name}`}
                    onClick={() => setPendingSectionDelete(section)}
                  >
                    <Trash2 className="text-destructive" />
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
                    onDuplicate={(lesson) => {
                      duplicateLesson.mutate(lesson.lessonId, {
                        onSuccess: (created) => setEditing(created),
                      });
                    }}
                    onReorder={persistOrder}
                    onCrossSectionMove={handleCrossSectionMove}
                  />
                </div>
              )}
            </div>
          ))}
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
        title={`Delete "${pendingSectionDelete?.name ?? ""}"?`}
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
        title={`Delete "${pendingItemDelete?.title ?? ""}"?`}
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
  onDuplicate,
  onReorder,
  onCrossSectionMove,
}: {
  section: CourseSubject;
  editable: boolean;
  onEdit: (lesson: CourseLesson) => void;
  onDelete: (lesson: CourseLesson) => void;
  onDuplicate: (lesson: CourseLesson) => void;
  onReorder: (lessons: CourseLesson[]) => void;
  onCrossSectionMove: (
    sourceSectionId: string,
    sourceLessonIndex: number,
    targetSectionId: string,
    targetIndex: number,
  ) => void;
}) {
  const sortable = useSortableIndex((from, to) => {
    onReorder(reorder(section.lessons, from, to));
  });

  function dispatchCrossSection(e: React.DragEvent, targetIndex: number) {
    const raw = e.dataTransfer.getData("application/x-curriculum-lesson");
    if (!raw) return;
    try {
      const parsed: unknown = JSON.parse(raw);
      if (
        typeof parsed !== "object" ||
        parsed === null ||
        !("sectionId" in parsed) ||
        !("lessonIndex" in parsed)
      ) {
        return;
      }
      const data = parsed as { sectionId: unknown; lessonIndex: unknown };
      if (
        typeof data.sectionId === "string" &&
        typeof data.lessonIndex === "number" &&
        data.sectionId !== section.subjectId
      ) {
        onCrossSectionMove(data.sectionId, data.lessonIndex, section.subjectId, targetIndex);
      }
    } catch {
    }
  }

  return (
    <div
      onDragOver={(e) => {
        if (section.lessons.length === 0) {
          const types = Array.from(e.dataTransfer.types);
          if (types.includes("application/x-curriculum-lesson")) {
            e.preventDefault();
          }
        }
      }}
      onDrop={(e) => {
        if (section.lessons.length === 0) {
          dispatchCrossSection(e, 0);
        }
      }}
    >
      {section.lessons.map((lesson, index) => {
        const lessonHandleProps = sortable.handleProps(index);
        const lessonRowProps = sortable.rowProps(index);
        const Icon = LESSON_TYPE_ICONS[lesson.type];
        const incomplete = isIncomplete(lesson);
        return (
          <div
            key={lesson.lessonId}
            className={cn(
              "flex min-w-0 flex-wrap items-center gap-1 px-1.5 py-1.5 transition-opacity hover:bg-muted/40 sm:gap-1.5 sm:px-2",
              sortable.itemClassName(index),
            )}
            {...lessonRowProps}
            onDragOver={(e) => {
              lessonRowProps.onDragOver(e);
              e.stopPropagation();
            }}
            onDrop={(e) => {
              lessonRowProps.onDrop(e);
              dispatchCrossSection(e, index);
            }}
          >
            <SortableHandle
              disabled={!editable}
              label={`Reorder ${lesson.title}`}
              className="size-9"
              {...lessonHandleProps}
              onDragStart={(e) => {
                lessonHandleProps.onDragStart(e);
                e.dataTransfer.setData(
                  "application/x-curriculum-lesson",
                  JSON.stringify({ sectionId: section.subjectId, lessonIndex: index }),
                );
              }}
            />
            <Icon className="size-3.5 shrink-0 text-muted-foreground" />
            <button
              type="button"
              onClick={() => onEdit(lesson)}
              className="min-w-0 flex-1 truncate text-left text-xs hover:underline sm:max-w-none"
            >
              {lesson.title}
            </button>

            {lesson.isFreePreview && (
              <span className="shrink-0 rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-foreground">
                Preview
              </span>
            )}
            {incomplete && (
              <span
                title="This item is missing something"
                className="flex shrink-0 items-center gap-1 text-[10px] text-destructive"
              >
                <AlertCircle className="size-3" />
                <span className="hidden min-[420px]:inline">Incomplete</span>
              </span>
            )}

            {editable && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label={`Duplicate ${lesson.title}`}
                onClick={() => onDuplicate(lesson)}
              >
                <Copy className="size-3.5" />
              </Button>
            )}

            {editable && (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-9"
                aria-label={`Delete ${lesson.title}`}
                onClick={() => onDelete(lesson)}
              >
                <Trash2 className="text-destructive" />
              </Button>
            )}
          </div>
        );
      })}
    </div>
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
