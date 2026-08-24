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
      className={cn(
        "flex size-8 shrink-0 cursor-grab items-center justify-center rounded-md text-muted-foreground",
        "hover:bg-muted hover:text-foreground active:cursor-grabbing",
        "disabled:cursor-default disabled:opacity-40",
        className,
      )}
      {...props}
    >
      <GripVertical className="size-3.5" />
    </button>
  );
}

export function useSortableIndex(onDrop: (from: number, to: number) => void) {
  const [from, setFrom] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);

  return {
    over,
    rowProps: (index: number) => ({
      onDragOver: (event: DragEvent) => {
        event.preventDefault();
        setOver(index);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const source = from;
        setFrom(null);
        setOver(null);
        if (source === null || source === index) return;
        onDrop(source, index);
      },
      onDragEnd: () => {
        setFrom(null);
        setOver(null);
      },
    }),
    handleProps: (index: number) => ({
      onDragStart: (event: DragEvent) => {
        setFrom(index);
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      },
    }),
  };
}
