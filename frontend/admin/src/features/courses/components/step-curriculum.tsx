"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";
import {
  ChevronDown,
  ChevronUp,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  GripVertical,
  Check,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useCreateBatchSubject,
  useUpdateBatchSubject,
  useDeleteBatchSubject,
  useBatchSubjects,
} from "@/features/batches/hooks/use-batches";
import {
  useCurriculum,
  useCreateLesson,
  useUpdateLesson,
  useDeleteLesson,
  useReorderLessons,
} from "../hooks/use-courses";
import type { CourseLesson, LessonType } from "../types";
import { LESSON_TYPE_LABELS } from "../types";

interface LessonRowProps {
  lesson: CourseLesson;
  batchId: string;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}

function LessonRow({
  lesson,
  batchId,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onDelete,
}: LessonRowProps) {
  const updateLesson = useUpdateLesson(batchId);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(lesson.title);
  const [freePreview, setFreePreview] = useState(lesson.isFreePreview);
  const [saving, setSaving] = useState(false);

  const save = useCallback(async () => {
    if (!title.trim()) {
      toast.error("Lesson title cannot be empty");
      return;
    }
    setSaving(true);
    try {
      await updateLesson.mutateAsync({
        lessonId: lesson.lessonId,
        dto: { title: title.trim(), isFreePreview: freePreview },
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }, [title, freePreview, lesson.lessonId, updateLesson]);

  const cancel = useCallback(() => {
    setTitle(lesson.title);
    setFreePreview(lesson.isFreePreview);
    setEditing(false);
  }, [lesson.title, lesson.isFreePreview]);

  return (
    <div className="group flex items-center gap-2 rounded-lg border border-border/60 bg-background px-3 py-2">
      <GripVertical className="size-3.5 shrink-0 text-muted-foreground/40" />

      <div className="min-w-0 flex-1">
        {editing ? (
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-7 text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") cancel();
            }}
          />
        ) : (
          <span className="text-sm font-medium">{lesson.title}</span>
        )}
      </div>

      <Badge variant="outline" className="shrink-0 text-[10px]">
        {LESSON_TYPE_LABELS[lesson.type]}
      </Badge>

      {editing && (
        <div className="flex items-center gap-1.5 shrink-0">
          <Label className="flex items-center gap-1 text-xs">
            <Switch
              checked={freePreview}
              onCheckedChange={setFreePreview}
              className="scale-75"
            />
            Free
          </Label>
        </div>
      )}

      {!editing && lesson.isFreePreview && (
        <Badge className="shrink-0 bg-amber-500 text-[10px]">Preview</Badge>
      )}

      <div
        className={cn(
          "flex shrink-0 items-center gap-0.5 transition-opacity",
          editing ? "opacity-100" : "opacity-0 group-hover:opacity-100",
        )}
      >
        {editing ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0 text-emerald-600"
              onClick={save}
              disabled={saving}
            >
              {saving ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0"
              onClick={cancel}
            >
              <X className="size-3.5" />
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0"
              onClick={onMoveUp}
              disabled={isFirst}
            >
              <ChevronUp className="size-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0"
              onClick={onMoveDown}
              disabled={isLast}
            >
              <ChevronDown className="size-3.5" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="size-7 p-0 text-destructive"
              onClick={onDelete}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

interface AddLessonRowProps {
  batchId: string;
  subjectId: string;
  nextOrder: number;
}

function AddLessonRow({ batchId, subjectId, nextOrder }: AddLessonRowProps) {
  const createLesson = useCreateLesson(batchId);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<LessonType>("VIDEO");

  const add = useCallback(async () => {
    if (!title.trim()) {
      toast.error("Enter a lesson title");
      return;
    }
    await createLesson.mutateAsync({
      subjectId,
      title: title.trim(),
      type,
      order: nextOrder,
    });
    setTitle("");
    setType("VIDEO");
    setOpen(false);
  }, [title, type, subjectId, nextOrder, createLesson]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-lg border border-dashed border-muted-foreground/30 bg-transparent px-3 py-2 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
      >
        <Plus className="size-3.5" />
        Add lesson
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="h-7 flex-1 text-sm"
        placeholder="Lesson title"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter") add();
          if (e.key === "Escape") setOpen(false);
        }}
      />
      <Select value={type} onValueChange={(v) => setType(v as LessonType)}>
        <SelectTrigger className="h-7 w-36 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {(Object.entries(LESSON_TYPE_LABELS) as [LessonType, string][]).map(
            ([v, label]) => (
              <SelectItem key={v} value={v} className="text-xs">
                {label}
              </SelectItem>
            ),
          )}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        className="h-7 px-3 text-xs"
        onClick={add}
        disabled={createLesson.isPending}
      >
        {createLesson.isPending ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          "Add"
        )}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        className="h-7 px-2"
        onClick={() => setOpen(false)}
      >
        <X className="size-3.5" />
      </Button>
    </div>
  );
}

interface SectionCardProps {
  batchId: string;
  subjectId: string;
  name: string;
  color: string | null;
  lessons: CourseLesson[];
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}

function SectionCard({
  batchId,
  subjectId,
  name,
  color,
  lessons,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onDelete,
}: SectionCardProps) {
  const updateSubject = useUpdateBatchSubject(batchId);
  const deleteLesson = useDeleteLesson(batchId);
  const reorderLessons = useReorderLessons(batchId);

  const [editing, setEditing] = useState(false);
  const [sectionName, setSectionName] = useState(name);
  const [confirmDelete, setConfirmDelete] = useState<CourseLesson | null>(null);

  const saveSection = useCallback(async () => {
    if (!sectionName.trim()) return;
    await updateSubject.mutateAsync({
      subjectId,
      dto: { name: sectionName.trim() },
    });
    setEditing(false);
  }, [sectionName, subjectId, updateSubject]);

  const moveLessonUp = useCallback(
    (idx: number) => {
      if (idx === 0) return;
      const sorted = [...lessons].sort((a, b) => a.order - b.order);
      const current = sorted[idx];
      const above = sorted[idx - 1];
      if (!current || !above) return;
      reorderLessons.mutate({
        lessons: [
          { lessonId: current.lessonId, order: above.order },
          { lessonId: above.lessonId, order: current.order },
        ],
      });
    },
    [lessons, reorderLessons],
  );

  const moveLessonDown = useCallback(
    (idx: number) => {
      const sorted = [...lessons].sort((a, b) => a.order - b.order);
      if (idx >= sorted.length - 1) return;
      const current = sorted[idx];
      const below = sorted[idx + 1];
      if (!current || !below) return;
      reorderLessons.mutate({
        lessons: [
          { lessonId: current.lessonId, order: below.order },
          { lessonId: below.lessonId, order: current.order },
        ],
      });
    },
    [lessons, reorderLessons],
  );

  const sortedLessons = [...lessons].sort((a, b) => a.order - b.order);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border/60 px-4 py-3">
        {color && (
          <span
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: color }}
          />
        )}

        {editing ? (
          <Input
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            className="h-7 flex-1 text-sm font-medium"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") saveSection();
              if (e.key === "Escape") {
                setSectionName(name);
                setEditing(false);
              }
            }}
          />
        ) : (
          <span className="flex-1 text-sm font-medium">{name}</span>
        )}

        <span className="text-[10px] text-muted-foreground">
          {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
        </span>

        <div className="flex items-center gap-0.5">
          {editing ? (
            <>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0 text-emerald-600"
                onClick={saveSection}
                disabled={updateSubject.isPending}
              >
                {updateSubject.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0"
                onClick={() => {
                  setSectionName(name);
                  setEditing(false);
                }}
              >
                <X className="size-3.5" />
              </Button>
            </>
          ) : (
            <>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0"
                onClick={() => setEditing(true)}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0"
                onClick={onMoveUp}
                disabled={isFirst}
              >
                <ChevronUp className="size-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0"
                onClick={onMoveDown}
                disabled={isLast}
              >
                <ChevronDown className="size-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="size-7 p-0 text-destructive"
                onClick={onDelete}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="space-y-1.5 p-3">
        {sortedLessons.map((lesson, idx) => (
          <LessonRow
            key={lesson.lessonId}
            lesson={lesson}
            batchId={batchId}
            isFirst={idx === 0}
            isLast={idx === sortedLessons.length - 1}
            onMoveUp={() => moveLessonUp(idx)}
            onMoveDown={() => moveLessonDown(idx)}
            onDelete={() => setConfirmDelete(lesson)}
          />
        ))}

        <AddLessonRow
          batchId={batchId}
          subjectId={subjectId}
          nextOrder={
            sortedLessons.length > 0
              ? (sortedLessons[sortedLessons.length - 1]?.order ?? 0) + 1
              : 0
          }
        />
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        onOpenChange={(o) => !o && setConfirmDelete(null)}
        title="Delete lesson"
        description={`Delete "${confirmDelete?.title}"? This cannot be undone.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (confirmDelete) {
            deleteLesson.mutate(confirmDelete.lessonId, {
              onSuccess: () => setConfirmDelete(null),
            });
          }
        }}
      />
    </div>
  );
}

interface AddSectionRowProps {
  batchId: string;
  nextOrder: number;
}

function AddSectionRow({ batchId, nextOrder }: AddSectionRowProps) {
  const createSubject = useCreateBatchSubject(batchId);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");

  const add = useCallback(async () => {
    if (!name.trim()) {
      toast.error("Enter a section name");
      return;
    }
    await createSubject.mutateAsync({
      name: name.trim(),
      displayOrder: nextOrder,
    });
    setName("");
    setOpen(false);
  }, [name, nextOrder, createSubject]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl border border-dashed border-muted-foreground/30 bg-transparent px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
      >
        <Plus className="size-4" />
        Add section
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/20 px-4 py-3">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="h-8 flex-1 text-sm"
        placeholder="Section name, e.g. Introduction"
        autoFocus
        onKeyDown={(e) => {
          if (e.key === "Enter") add();
          if (e.key === "Escape") setOpen(false);
        }}
      />
      <Button
        size="sm"
        onClick={add}
        disabled={createSubject.isPending}
      >
        {createSubject.isPending ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          "Add"
        )}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
        <X className="size-4" />
      </Button>
    </div>
  );
}

interface StepCurriculumProps {
  batchId: string;
  onPrev: () => void;
  onNext: () => void;
}

export function StepCurriculum({ batchId, onPrev, onNext }: StepCurriculumProps) {
  const { data: subjects = [], isLoading: subjectsLoading } =
    useBatchSubjects(batchId);
  const { data: curriculum = [], isLoading: curriculumLoading } =
    useCurriculum(batchId);

  const updateSubject = useUpdateBatchSubject(batchId);
  const deleteSubject = useDeleteBatchSubject(batchId);

  const [confirmDeleteSection, setConfirmDeleteSection] = useState<
    string | null
  >(null);

  const isLoading = subjectsLoading || curriculumLoading;

  const sortedSubjects = [...subjects].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );

  const moveSectionUp = useCallback(
    (idx: number) => {
      if (idx === 0) return;
      const current = sortedSubjects[idx];
      const above = sortedSubjects[idx - 1];
      if (!current || !above) return;
      updateSubject.mutate({
        subjectId: current.subjectId,
        dto: { displayOrder: above.displayOrder },
      });
      updateSubject.mutate({
        subjectId: above.subjectId,
        dto: { displayOrder: current.displayOrder },
      });
    },
    [sortedSubjects, updateSubject],
  );

  const moveSectionDown = useCallback(
    (idx: number) => {
      if (idx >= sortedSubjects.length - 1) return;
      const current = sortedSubjects[idx];
      const below = sortedSubjects[idx + 1];
      if (!current || !below) return;
      updateSubject.mutate({
        subjectId: current.subjectId,
        dto: { displayOrder: below.displayOrder },
      });
      updateSubject.mutate({
        subjectId: below.subjectId,
        dto: { displayOrder: current.displayOrder },
      });
    },
    [sortedSubjects, updateSubject],
  );

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    );
  }

  const lessonsBySubject = new Map<string, CourseLesson[]>(
    subjects.map((s) => [s.subjectId, []]),
  );
  for (const subject of curriculum) {
    lessonsBySubject.set(subject.subjectId, subject.lessons);
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Sections are your course chapters. Add lessons inside each section.
        Use the arrows to reorder.
      </p>

      {sortedSubjects.map((subject, idx) => (
        <SectionCard
          key={subject.subjectId}
          batchId={batchId}
          subjectId={subject.subjectId}
          name={subject.name}
          color={subject.color}
          lessons={lessonsBySubject.get(subject.subjectId) ?? []}
          isFirst={idx === 0}
          isLast={idx === sortedSubjects.length - 1}
          onMoveUp={() => moveSectionUp(idx)}
          onMoveDown={() => moveSectionDown(idx)}
          onDelete={() => setConfirmDeleteSection(subject.subjectId)}
        />
      ))}

      <AddSectionRow
        batchId={batchId}
        nextOrder={
          sortedSubjects.length > 0
            ? (sortedSubjects[sortedSubjects.length - 1]?.displayOrder ?? 0) + 1
            : 0
        }
      />

      <div className="flex justify-between pt-2">
        <Button variant="outline" onClick={onPrev}>
          Back
        </Button>
        <Button onClick={onNext}>Continue to videos</Button>
      </div>

      <ConfirmDialog
        open={!!confirmDeleteSection}
        onOpenChange={(o) => !o && setConfirmDeleteSection(null)}
        title="Delete section"
        description="This will delete the section and all its lessons. This cannot be undone."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (confirmDeleteSection) {
            deleteSubject.mutate(confirmDeleteSection, {
              onSuccess: () => setConfirmDeleteSection(null),
            });
          }
        }}
      />
    </div>
  );
}
