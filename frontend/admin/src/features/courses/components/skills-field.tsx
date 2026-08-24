"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SkillsFieldProps {
  value: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}

export function SkillsField({ value, disabled, onChange }: SkillsFieldProps) {
  const [draft, setDraft] = useState("");

  function add() {
    const skill = draft.trim();
    if (skill.length === 0) return;
    const exists = value.some(
      (existing) => existing.toLowerCase() === skill.toLowerCase(),
    );
    if (!exists) onChange([...value, skill]);
    setDraft("");
  }

  return (
    <div className="space-y-2">
      <Label className="text-xs font-medium">Skills taught</Label>
      <p className="text-xs text-muted-foreground">
        Used by skill-based search and recommendations. Press Enter to add.
      </p>

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((skill) => (
            <Badge key={skill} variant="secondary" className="gap-1 pr-1">
              {skill}
              {!disabled && (
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  onClick={() =>
                    onChange(value.filter((existing) => existing !== skill))
                  }
                  className="rounded-sm p-0.5 hover:bg-muted"
                >
                  <X className="size-3" />
                </button>
              )}
            </Badge>
          ))}
        </div>
      )}

      <Input
        value={draft}
        disabled={disabled}
        className="h-9"
        placeholder="React, TypeScript, Testing…"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={add}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add();
          }
        }}
      />
    </div>
  );
}
