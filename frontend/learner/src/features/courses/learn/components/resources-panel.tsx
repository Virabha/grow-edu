"use client";

import { AlertCircle, AlertTriangle, Download, FileText } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlayerResources, useResolvedFile } from "@/lib/hooks/use-course-player";
import type {
  FileAvailability,
  PlayerResource,
} from "@/lib/api/services/course-player";
import { cn } from "@/lib/utils";
import { playerCardClass, playerEmptyClass, playerEyebrowClass } from "../lib/player-ui";

interface ResourcesPanelProps {
  batchId: string;
  lessonId: string | null;
  lessonTitle: string | null;
  lessonDocumentKey: string | null;
  lessonDocumentPageCount: number | null;
}

interface ResourceRow {
  id: string;
  title: string;
  url: string | null;
  fileSize: number | null;
  pageCount: number | null;
  typeLabel: string;
  fileMissing: boolean;
  availability: FileAvailability;
}

function formatFileSize(bytes: number | null): string {
  if (bytes === null) return "";
  if (bytes < 1024) return `${String(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const TYPE_LABELS: Record<string, string> = {
  DPP: "Daily Practice Problems",
  NOTES: "Notes",
  REFERENCE: "Reference Material",
};

function toRow(resource: PlayerResource): ResourceRow {
  return {
    id: resource.resourceId,
    title: resource.title,
    url: resource.downloadUrl ?? resource.viewUrl ?? resource.fileUrl,
    fileSize: resource.fileSize,
    pageCount: resource.pageCount,
    typeLabel: TYPE_LABELS[resource.type] ?? resource.type,
    fileMissing: resource.fileMissing,
    availability: resource.fileAvailability ?? "available",
  };
}

function ResourceEntry({ row }: { row: ResourceRow }) {
  const meta = [
    row.typeLabel,
    formatFileSize(row.fileSize),
    row.pageCount !== null && row.pageCount > 0 ? `${String(row.pageCount)} pages` : "",
  ]
    .filter((part) => part !== "")
    .join(" · ");

  if (row.fileMissing) {
    return (
      <div
        className={cn(
          playerCardClass,
          "flex items-center gap-3 p-3 text-sm opacity-70",
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-destructive">
          <AlertCircle className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 font-medium">{row.title}</p>
          <p className="text-xs text-destructive">This file is no longer available</p>
        </div>
      </div>
    );
  }

  if (row.url === null) {
    return (
      <div
        className={cn(
          playerCardClass,
          "flex items-center gap-3 p-3 text-sm opacity-70",
        )}
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-amber-600 dark:text-amber-500">
          <AlertTriangle className="size-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-1 font-medium">{row.title}</p>
          <p className="text-xs text-amber-600 dark:text-amber-500">
            We could not check this file right now
          </p>
        </div>
      </div>
    );
  }

  const unverified = row.availability === "unknown";

  return (
    <a
      href={row.url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        playerCardClass,
        "flex items-center gap-3 p-3 text-sm transition-colors hover:border-primary/45 hover:bg-muted/40",
      )}
    >
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background",
          unverified ? "text-amber-600 dark:text-amber-500" : "text-primary",
        )}
      >
        {unverified ? (
          <AlertTriangle className="size-3.5" />
        ) : (
          <Download className="size-3.5" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-1 font-medium">{row.title}</p>
        {unverified ? (
          <p className="text-xs text-amber-600 dark:text-amber-500">
            We could not verify this file, but you can still try opening it
          </p>
        ) : meta !== "" ? (
          <p className="text-xs text-muted-foreground">{meta}</p>
        ) : null}
      </div>
    </a>
  );
}

function ResourceGroup({ label, rows }: { label: string; rows: ResourceRow[] }) {
  if (rows.length === 0) return null;
  return (
    <div>
      <p className={cn(playerEyebrowClass, "mb-2")}>{label}</p>
      <ul className="space-y-2">
        {rows.map((row) => (
          <li key={row.id}>
            <ResourceEntry row={row} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ResourcesPanel({
  batchId,
  lessonId,
  lessonTitle,
  lessonDocumentKey,
  lessonDocumentPageCount,
}: ResourcesPanelProps) {
  const { data: resources = [], isLoading } = usePlayerResources(batchId);
  const { data: lessonDocument, isLoading: documentLoading } =
    useResolvedFile(lessonDocumentKey);

  const linkedToLesson = (resource: PlayerResource) =>
    lessonId !== null &&
    (resource.lessonId === lessonId || resource.attachedToLessonId === lessonId);

  const lessonRows = resources.filter(linkedToLesson).map(toRow);
  const batchRows = resources.filter((r) => !linkedToLesson(r)).map(toRow);

  const documentAlreadyListed =
    lessonDocumentKey !== null &&
    resources.some(
      (r) => linkedToLesson(r) && r.fileKey === lessonDocumentKey,
    );

  if (
    lessonDocumentKey !== null &&
    !documentAlreadyListed &&
    !documentLoading
  ) {
    lessonRows.unshift({
      id: `lesson-document-${lessonDocumentKey}`,
      title: lessonTitle ?? "Lesson document",
      url: lessonDocument?.url ?? null,
      fileSize: null,
      pageCount: lessonDocumentPageCount,
      typeLabel: "Lesson document",
      fileMissing: lessonDocument?.fileMissing ?? false,
      availability: lessonDocument?.fileAvailability ?? "unknown",
    });
  }

  const isEmpty = lessonRows.length === 0 && batchRows.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3.5 pt-3 pb-3.5">
        {isLoading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((n) => (
              <Skeleton key={n} className="h-12 w-full" />
            ))}
          </div>
        ) : isEmpty ? (
          <div className={playerEmptyClass}>
            <FileText className="size-5 text-primary" />
            <p className="mt-2.5 font-display text-sm font-medium">
              No resources for this lesson
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Your instructor will post materials here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <ResourceGroup label="This lesson" rows={lessonRows} />
            <ResourceGroup label="Batch materials" rows={batchRows} />
          </div>
        )}
      </div>
    </div>
  );
}
