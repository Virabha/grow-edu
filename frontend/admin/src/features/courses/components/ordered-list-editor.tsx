"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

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
  const [entries, setEntries] = useState<string[]>(value);

  useEffect(() => {
    setEntries(value);
  }, [value]);

  function edit(index: number, text: string) {
    const next = entries.map((entry, i) => (i === index ? text : entry));
    setEntries(next);
    onChange(next.filter((entry) => entry.trim().length > 0));
  }

  function add() {
    setEntries([...entries, ""]);
  }

  function remove(index: number) {
    const next = entries.filter((_, i) => i !== index);
    setEntries(next);
    onChange(next.filter((entry) => entry.trim().length > 0));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= entries.length) return;
    const next = [...entries];
    const moved = next[index];
    const displaced = next[target];
    if (moved === undefined || displaced === undefined) return;
    next[index] = displaced;
    next[target] = moved;
    setEntries(next);
    onReorder(next.filter((entry) => entry.trim().length > 0));
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">{label}</Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

      <div className="space-y-2">
        {entries.map((entry, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <span className="w-5 shrink-0 text-center text-xs text-muted-foreground">
              {index + 1}
            </span>
            <Input
              value={entry}
              disabled={disabled}
              placeholder={placeholder}
              onChange={(e) => edit(index, e.target.value)}
              className="min-w-0 flex-1"
            />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={disabled || index === 0}
              aria-label={`Move ${label} entry ${index + 1} up`}
              onClick={() => move(index, -1)}
            >
              <ArrowUp className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={disabled || index === entries.length - 1}
              aria-label={`Move ${label} entry ${index + 1} down`}
              onClick={() => move(index, 1)}
            >
              <ArrowDown className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              disabled={disabled}
              aria-label={`Remove ${label} entry ${index + 1}`}
              onClick={() => remove(index)}
            >
              <Trash2 className="size-3.5 text-destructive" />
            </Button>
          </div>
        ))}
      </div>

      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={disabled}
        onClick={add}
      >
        <Plus className="mr-1.5 size-3.5" />
        {addLabel}
      </Button>
    </div>
  );
}
