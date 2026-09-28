"use client";

import { Eye, EyeOff } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import {
  SortableHandle,
  useSortableIndex,
  reorder as reorderItems,
} from "@/features/courses/components/sortable-list";
import { cn } from "@/lib/utils";
import { SECTION_LABELS, sectionLabel } from "./section-meta";
import { PaneCollapseButton } from "./studio-panes";

export type RailSection = {
  id: string;
  key: string;
  name: string;
  visible: boolean;
};

function kindLabel(section: RailSection) {
  const title = sectionLabel(section.key, section.name);
  const kind = SECTION_LABELS[section.key] ?? section.key;
  if (kind.toLowerCase() === title.toLowerCase()) return null;
  return kind;
}

const FIXED = [
  { key: "footer", label: "Footer" },
  { key: "page-chrome", label: "Other pages" },
] as const;

export function SectionRail({
  sections,
  selected,
  onSelect,
  onToggle,
  onReorder,
  busy,
}: {
  sections: RailSection[];
  selected: string;
  onSelect: (key: string) => void;
  onToggle: (section: RailSection, visible: boolean) => void;
  onReorder: (ids: string[]) => void;
  busy: boolean;
}) {
  const sortable = useSortableIndex((from, to) => {
    onReorder(reorderItems(sections, from, to).map((section) => section.id));
  });

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-md border border-border bg-card">
      <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0">
          <p className="text-xs font-medium">Page sections</p>
          <p className="text-[11px] text-muted-foreground">Drag to reorder. Toggle to show or hide.</p>
        </div>
        <PaneCollapseButton label="Collapse page sections" />
      </div>
      <div className="h-0 min-h-0 flex-1 overflow-y-auto overscroll-contain scrollbar-hide">
        <ol>
          {sections.map((section, index) => (
            <li
              key={section.id}
              className={cn(
                "flex items-center gap-1 border-b border-border px-1.5 py-1",
                !section.visible && "opacity-60",
                sortable.itemClassName(index),
                selected === section.key && "bg-primary/5",
              )}
              {...sortable.rowProps(index)}
            >
              <SortableHandle
                disabled={busy}
                label={`Reorder ${sectionLabel(section.key, section.name)}`}
                className="size-7"
                {...sortable.handleProps(index)}
              />
              <button
                type="button"
                onClick={() => onSelect(section.key)}
                className="min-w-0 flex-1 rounded-md px-1 py-1 text-left hover:bg-muted/60"
              >
                <span className="block truncate text-sm font-medium">
                  {sectionLabel(section.key, section.name)}
                </span>
                {kindLabel(section) ? (
                  <span className="block truncate text-[10px] text-muted-foreground">
                    {kindLabel(section)}
                  </span>
                ) : null}
              </button>
              <span className="sr-only">{section.visible ? "Shown" : "Hidden"}</span>
              {section.visible ? (
                <Eye className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <EyeOff className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <Switch
                checked={section.visible}
                onCheckedChange={(next) => onToggle(section, next)}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => event.stopPropagation()}
                aria-label={
                  section.visible
                    ? `Hide ${sectionLabel(section.key, section.name)}`
                    : `Show ${sectionLabel(section.key, section.name)}`
                }
                className="shrink-0"
              />
            </li>
          ))}
        </ol>
        <div className="px-2 py-2">
          <p className="px-1 pb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
            Also on this page
          </p>
          {FIXED.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={cn(
                "flex w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted/60",
                selected === item.key && "bg-primary/5 font-medium",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
