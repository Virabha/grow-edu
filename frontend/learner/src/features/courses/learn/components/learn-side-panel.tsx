"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FlatLesson, PanelId } from "../lib/learn-helpers";
import { PANEL_LABELS } from "./learn-toolbar";
import { NotesPanel, QAPanel, ResourcesPanel } from "./side-panels";
import { playerEyebrowClass } from "../lib/player-ui";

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
      <aside className="absolute inset-y-0 right-0 z-30 flex h-full w-full max-w-[22rem] flex-col border-l border-border bg-card shadow-xl sm:relative sm:z-auto sm:max-w-none sm:w-[22rem] sm:shadow-none">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2">
          <span className={playerEyebrowClass}>{PANEL_LABELS[activePanel]?.label}</span>
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={onClose}
            aria-label="Close panel"
          >
            <X className="size-3.5" />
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
