"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import type { ContentBlock } from "../types";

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
          className="rounded-lg border border-border bg-muted/20 p-3 space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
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
                size="sm"
                className="h-6 w-6 p-0"
                disabled={disabled || index === 0}
                onClick={() => moveUp(index)}
              >
                <ChevronUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                disabled={disabled || index === value.length - 1}
                onClick={() => moveDown(index)}
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                disabled={disabled}
                onClick={() => remove(index)}
              >
                <Trash2 className="h-3.5 w-3.5" />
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
              className="text-sm resize-y"
            />
          ) : block.type === "CODE" ? (
            <div className="space-y-2">
              <div>
                <Label className="text-xs">Language</Label>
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
                  className="h-7 text-xs mt-1"
                  disabled={disabled}
                />
              </div>
              <div>
                <Label className="text-xs">Code</Label>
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
                  className="mt-1 font-mono text-sm resize-y"
                />
              </div>
            </div>
          ) : block.type === "MATH" ? (
            <p className="text-xs text-muted-foreground font-mono bg-muted rounded px-2 py-1">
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
          size="sm"
          onClick={addText}
          disabled={disabled}
          className="gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add text
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addCode}
          disabled={disabled}
          className="gap-1.5"
        >
          <Plus className="h-3.5 w-3.5" />
          Add code
        </Button>
      </div>
    </div>
  );
}
