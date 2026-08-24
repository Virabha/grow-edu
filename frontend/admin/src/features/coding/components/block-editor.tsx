"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { ContentBlock } from "../types";
import { FIELD_CLS } from "./form-styles";

interface BlockEditorProps {
  value: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  disabled?: boolean;
}

function swapBlocks(arr: ContentBlock[], i: number, j: number): ContentBlock[] {
  const next = [...arr];
  const a = next[i];
  const b = next[j];
  if (a === undefined || b === undefined) return arr;
  next[i] = b;
  next[j] = a;
  return next;
}

export function BlockEditor({ value, onChange, disabled = false }: BlockEditorProps) {
  function addText() {
    onChange([...value, { type: "TEXT", text: "" }]);
  }

  function addCode() {
    onChange([...value, { type: "CODE", language: "", code: "" }]);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function moveUp(index: number) {
    if (index === 0) return;
    onChange(swapBlocks(value, index - 1, index));
  }

  function moveDown(index: number) {
    if (index === value.length - 1) return;
    onChange(swapBlocks(value, index, index + 1));
  }

  function updateBlock(index: number, block: ContentBlock) {
    onChange(value.map((b, i) => (i === index ? block : b)));
  }

  return (
    <div className="space-y-3">
      {value.map((block, index) => (
        <div
          key={index}
          className="space-y-2 rounded-xl border border-border bg-muted/30 p-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              {block.type === "TEXT"
                ? "Text"
                : block.type === "CODE"
                  ? "Code"
                  : block.type === "MATH"
                    ? "Math (read-only)"
                    : "Image (read-only)"}
            </span>
            <div className="flex items-center gap-0.5">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                disabled={disabled || index === 0}
                aria-label="Move block up"
                onClick={() => moveUp(index)}
              >
                <ChevronUp />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0"
                disabled={disabled || index === value.length - 1}
                aria-label="Move block down"
                onClick={() => moveDown(index)}
              >
                <ChevronDown />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 text-destructive hover:text-destructive"
                disabled={disabled}
                aria-label="Remove block"
                onClick={() => remove(index)}
              >
                <Trash2 />
              </Button>
            </div>
          </div>

          {block.type === "TEXT" ? (
            <Textarea
              value={block.text}
              onChange={(e) =>
                updateBlock(index, { type: "TEXT", text: e.target.value })
              }
              placeholder="Enter text content…"
              rows={3}
              disabled={disabled}
              className="resize-y text-sm"
            />
          ) : block.type === "CODE" ? (
            <div className="space-y-3">
              <div>
                <Label className="text-xs font-medium">Language</Label>
                <Input
                  value={block.language}
                  onChange={(e) =>
                    updateBlock(index, {
                      type: "CODE",
                      language: e.target.value,
                      code: block.code,
                    })
                  }
                  placeholder="e.g. javascript, python, html"
                  className={`mt-1 ${FIELD_CLS}`}
                  disabled={disabled}
                />
              </div>
              <div>
                <Label className="text-xs font-medium">Code</Label>
                <Textarea
                  value={block.code}
                  onChange={(e) =>
                    updateBlock(index, {
                      type: "CODE",
                      language: block.language,
                      code: e.target.value,
                    })
                  }
                  placeholder="Enter code…"
                  rows={6}
                  disabled={disabled}
                  className="mt-1 resize-y font-mono text-sm"
                />
              </div>
            </div>
          ) : block.type === "MATH" ? (
            <p className="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">
              {block.latex}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Image: {block.fileId}
              {block.alt !== undefined ? ` — ${block.alt}` : ""}
            </p>
          )}
        </div>
      ))}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-1.5"
          onClick={addText}
          disabled={disabled}
        >
          <Plus className="size-3.5" />
          Add text
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-9 gap-1.5"
          onClick={addCode}
          disabled={disabled}
        >
          <Plus className="size-3.5" />
          Add code
        </Button>
      </div>
    </div>
  );
}
