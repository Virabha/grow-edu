"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import { PANEL_LABELS } from "./learn-toolbar";
import { NotesPanel, QAPanel, ResourcesPanel } from "./side-panels";

export function LearnSidePanel({
  batchId,
  selectedLessonId,
  selectedLessonMeta,
  activePanel,
  onClose,
}: {
  batchId: string;
  selectedLessonId: string | null;
  selectedLessonMeta: FlatLesson | null;
  activePanel: PanelId;
  onClose: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className="absolute inset-0 z-20 bg-foreground/40 sm:hidden"
        onClick={onClose}
        aria-label="Close panel"
      />
      <aside className="absolute inset-x-0 bottom-0 z-30 flex h-[min(72dvh,34rem)] w-full flex-col rounded-t-xl border border-border bg-card shadow-2xl sm:relative sm:inset-auto sm:h-full sm:w-80 sm:rounded-none sm:border-y-0 sm:border-r-0 sm:shadow-none">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-3 py-2">
          <span className="text-sm font-semibold text-foreground">
            {PANEL_LABELS[activePanel]?.label}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            className="shadow-xs"
            onClick={onClose}
            aria-label="Close panel"
          >
            <X className="size-4" />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-hidden">
          {activePanel === "notes" && selectedLessonId ? (
            <NotesPanel batchId={batchId} lessonId={selectedLessonId} />
          ) : null}
          {activePanel === "qa" && selectedLessonId ? (
            <QAPanel
              key={selectedLessonId}
              batchId={batchId}
              lessonId={selectedLessonId}
              subjectId={selectedLessonMeta?.subjectId}
            />
          ) : null}
          {activePanel === "resources" ? (
            <ResourcesPanel
              batchId={batchId}
              lessonId={selectedLessonId}
              lessonTitle={selectedLessonMeta?.title ?? null}
              lessonDocumentKey={
                selectedLessonMeta?.type === "DOCUMENT"
                  ? selectedLessonMeta.documentFileKey
                  : null
              }
              lessonDocumentPageCount={selectedLessonMeta?.documentPageCount ?? null}
            />
          ) : null}
        </div>
      </aside>
    </>
  );
}
