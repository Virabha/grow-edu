"use client";

import { Radio } from "lucide-react";
import type { ItemFieldsProps } from "./shared";

export function LiveSessionItemFields({ lesson }: ItemFieldsProps) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Live session</p>
      <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3">
        <Radio className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">
          {lesson.sessionId
            ? "This item points at a scheduled session in the timetable."
            : "This item is not linked to a session yet."}{" "}
          Scheduling, providers and recording are handled in the batch sessions
          area.
        </p>
      </div>
    </div>
  );
}
