"use client";

import { useState, type ButtonHTMLAttributes, type DragEvent } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

export function reorder<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return items;
  next.splice(to, 0, moved);
  return next;
}

export function SortableHandle({
  disabled,
  label,
  className,
  onClick,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      type="button"
      draggable={!disabled}
      aria-label={label}
      disabled={disabled}
      {...props}
      onClick={(event) => {
        // Grip is drag-only — never act as a regular button click target.
        event.preventDefault();
        event.stopPropagation();
        onClick?.(event);
      }}
      className={cn(
        "flex size-9 shrink-0 touch-none select-none items-center justify-center rounded-md",
        "cursor-grab text-muted-foreground",
        "hover:bg-muted hover:text-foreground active:cursor-grabbing",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:cursor-default disabled:opacity-40",
        className,
      )}
    >
      <GripVertical className="size-4" aria-hidden />
    </button>
  );
}

/** Shared row styles while dragging / hovering a drop target. */
export function sortableItemClassName(
  index: number,
  state: { from: number | null; over: number | null },
) {
  return cn(
    state.from === index && "opacity-50",
    state.over === index &&
      state.from !== index &&
      "bg-primary/5 ring-2 ring-primary/40",
  );
}

export function useSortableIndex(onDrop: (from: number, to: number) => void) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  const clear = () => {
    setFrom(null);
    setOver(null);
  };

  return {
    from,
    over,
    itemClassName: (index: number) =>
      sortableItemClassName(index, { from, over }),
    rowProps: (index: number) => ({
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(index);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const source = from;
        clear();
        if (source === null || source === index) return;
        onDrop(source, index);
      },
      onDragEnd: clear,
    }),
    handleProps: (index: number) => ({
      onDragStart: (event: DragEvent) => {
        setFrom(index);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      },
      onDragEnd: clear,
    }),
  };
}
