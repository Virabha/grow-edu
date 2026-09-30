"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type {
  InlineAnswer,
  InlineQuestion,
} from "@/lib/api/services/course-player";

function plain(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .map((block) => {
      if (typeof block !== "object" || block === null) return "";
      const row = block as Record<string, unknown>;
      if (typeof row.text === "string") return row.text;
      if (typeof row.code === "string") return row.code;
      return "";
    })
    .filter(Boolean)
    .join(" ");
}

export function InlineQuestionCard({
  question,
  saved,
  pending,
  onSubmit,
}: {
  question: InlineQuestion;
  saved: InlineAnswer | undefined;
  pending: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const prompt = plain(question.prompt);
  const options = question.options ?? [];
  const multiple = question.type === "MULTIPLE_CORRECT";
  const numeric = question.type === "NUMERIC";
  const choice = options.length > 0 && !numeric;
  const [picked, setPicked] = useState<string[]>(() => savedIds(saved?.response));
  const [value, setValue] = useState(() =>
    typeof saved?.response === "number" ? String(saved.response) : "",
  );

  return (
    <div className="my-4 rounded-lg border border-border bg-muted/30 p-3.5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Question
      </p>
      {prompt ? (
        <p className="mt-1 text-sm font-medium leading-relaxed text-foreground">{prompt}</p>
      ) : null}
      {choice ? (
        <ul className="mt-3 space-y-1.5">
          {options.map((option) => {
            const selected = picked.includes(option.id);
            return (
              <li key={option.id}>
                <button
                  type="button"
                  className={cn(
                    "flex w-full items-start gap-2 rounded-md border px-2.5 py-2 text-left text-sm",
                    selected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-background hover:bg-muted/60",
                  )}
                  onClick={() =>
                    setPicked((current) =>
                      multiple
                        ? current.includes(option.id)
                          ? current.filter((id) => id !== option.id)
                          : [...current, option.id]
                        : [option.id],
                    )
                  }
                >
                  <span
                    className={cn(
                      "mt-0.5 size-3.5 shrink-0 border border-border",
                      multiple ? "rounded-sm" : "rounded-full",
                      selected && "border-primary bg-primary",
                    )}
                  />
                  <span>{plain(option.content) || "Option"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {numeric ? (
        <input
          type="number"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="mt-3 h-9 w-full max-w-xs rounded-md border border-border bg-background px-2.5 text-sm"
          placeholder="Your answer"
        />
      ) : null}
      {!choice && !numeric ? (
        <p className="mt-2 text-sm text-muted-foreground">
          Read this carefully, then continue with the lesson.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={pending || !canSubmit(choice, multiple, picked, numeric, value)}
            onClick={() =>
              onSubmit(
                numeric
                  ? Number(value)
                  : multiple
                    ? picked
                    : picked[0],
              )
            }
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : null}
            {saved ? "Check again" : "Check answer"}
          </Button>
          <Outcome outcome={saved?.outcome} />
        </div>
      )}
    </div>
  );
}

function canSubmit(
  choice: boolean,
  multiple: boolean,
  picked: string[],
  numeric: boolean,
  value: string,
) {
  if (numeric) return value.trim().length > 0 && Number.isFinite(Number(value));
  if (choice) return multiple ? picked.length > 0 : picked.length === 1;
  return false;
}

function savedIds(response: unknown): string[] {
  if (typeof response === "string" && response.length > 0) return [response];
  if (!Array.isArray(response)) return [];
  return response.filter((id): id is string => typeof id === "string");
}

function Outcome({ outcome }: { outcome: InlineAnswer["outcome"] | undefined }) {
  if (!outcome || outcome === "SKIPPED") return null;
  const correct = outcome === "CORRECT";
  const partial = outcome === "PARTIAL";
  const Icon = correct || partial ? CheckCircle2 : XCircle;
  const label = correct ? "Correct" : partial ? "Partly correct" : "Not quite";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium",
        correct || partial ? "text-primary" : "text-destructive",
      )}
    >
      <Icon className="size-3.5" />
      {label}
    </span>
  );
}
