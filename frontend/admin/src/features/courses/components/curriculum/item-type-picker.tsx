"use client";

import {
  BookOpen,
  Code2,
  FileText,
  Headphones,
  ListChecks,
  PenLine,
  Radio,
  Type,
  Video,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  LESSON_TYPE_HINTS,
  LESSON_TYPE_LABELS,
  type LessonType,
} from "../../types";

const ORDER: LessonType[] = [
  "VIDEO",
  "RICH",
  "DOCUMENT",
  "AUDIO",
  "QUIZ",
  "CODING",
  "ASSIGNMENT",
  "LIVE_SESSION",
  "TEXT",
];

export const LESSON_TYPE_ICONS: Record<
  LessonType,
  React.ComponentType<{ className?: string }>
> = {
  VIDEO: Video,
  RICH: BookOpen,
  DOCUMENT: FileText,
  AUDIO: Headphones,
  QUIZ: ListChecks,
  CODING: Code2,
  ASSIGNMENT: PenLine,
  LIVE_SESSION: Radio,
  TEXT: Type,
};

interface ItemTypePickerProps {
  onPick: (type: LessonType) => void;
  disabled?: boolean;
}

export function ItemTypePicker({ onPick, disabled }: ItemTypePickerProps) {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2">
      {ORDER.map((type) => {
        const Icon = LESSON_TYPE_ICONS[type];
        return (
          <Button
            key={type}
            type="button"
            variant="outline"
            disabled={disabled}
            onClick={() => onPick(type)}
            className="h-auto justify-start gap-2.5 px-3 py-2.5 text-left"
          >
            <Icon className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0">
              <span className="block text-xs font-medium">
                {LESSON_TYPE_LABELS[type]}
              </span>
              <span className="block truncate text-[11px] font-normal text-muted-foreground">
                {LESSON_TYPE_HINTS[type]}
              </span>
            </span>
          </Button>
        );
      })}
    </div>
  );
}
