"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { reorder, SortableHandle, useSortableIndex } from "./sortable-list";

interface OrderedListEditorProps {
  label: string;
  hint?: string;
  placeholder: string;
  addLabel: string;
  value: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
  onReorder: (next: string[]) => void;
}

export function OrderedListEditor({
  label,
  hint,
  placeholder,
  addLabel,
  value,
  disabled,
  onChange,
  onReorder,
}: OrderedListEditorProps) {
  const committed = useMemo(() => value ?? [], [value]);
  const [entries, setEntries] = useState<string[]>(committed);
  const focusLast = useRef(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  const sortable = useSortableIndex((from, to) => {
    const next = reorder(entries, from, to);
    setEntries(next);
    onReorder(next.filter((entry) => entry.trim().length > 0));
  });

  useEffect(() => {
    setEntries((current) => {
      const filled = current.filter((entry) => entry.trim().length > 0);
      const unchanged =
        filled.length === committed.length &&
        filled.every((entry, index) => entry === committed[index]);
      return unchanged ? current : committed;
    });
  }, [committed]);

  useEffect(() => {
    if (!focusLast.current) return;
    focusLast.current = false;
    inputs.current[entries.length - 1]?.focus();
  }, [entries.length]);

  function edit(index: number, text: string) {
    const next = entries.map((entry, i) => (i === index ? text : entry));
    setEntries(next);
    onChange(next.filter((entry) => entry.trim().length > 0));
  }

  function add() {
    if (entries.some((entry) => entry.trim().length === 0)) {
      inputs.current[entries.findIndex((e) => e.trim().length === 0)]?.focus();
      return;
    }
    focusLast.current = true;
    setEntries([...entries, ""]);
  }

  function remove(index: number) {
    const next = entries.filter((_, i) => i !== index);
    setEntries(next);
    onChange(next.filter((entry) => entry.trim().length > 0));
  }

  return (
    <div className="space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Label className="text-xs font-medium">{label}</Label>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="size-9 shrink-0"
          disabled={disabled}
          aria-label={addLabel}
          title={addLabel}
          onClick={add}
        >
          <Plus />
        </Button>
      </div>

      {entries.length === 0 && (
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={add}
          className="h-9 w-full justify-center border-dashed text-xs font-normal text-muted-foreground hover:text-foreground"
        >
          <Plus className="mr-1.5 size-3.5" />
          {addLabel}
        </Button>
      )}

      <div className="space-y-2">
        {entries.map((entry, index) => (
          <div
            key={index}
            className={cn(
              "flex items-center gap-1.5 rounded-md",
              sortable.over === index && "ring-1 ring-primary/40",
            )}
            {...sortable.rowProps(index)}
          >
            <SortableHandle
              disabled={disabled}
              label={`Reorder ${label} ${index + 1}`}
              className="size-9"
              {...sortable.handleProps(index)}
            />
            <Input
              ref={(node) => {
                inputs.current[index] = node;
              }}
              value={entry}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => edit(index, e.target.value)}
              className="h-9 min-w-0 flex-1"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="size-9 shrink-0"
              disabled={disabled}
              aria-label={`Remove ${label} entry ${index + 1}`}
              onClick={() => remove(index)}
            >
              <Trash2 className="text-destructive" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
