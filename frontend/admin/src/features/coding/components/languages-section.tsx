"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import type { FieldPath } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info, Pencil, Plus } from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import { useCodingLanguages, useUpsertLanguage } from "../hooks/use-coding";
import type { LanguageOption, ProblemDetail, ProblemLanguage } from "../types";
import { FIELD_CLS, FORM_PANEL_CLS, LABEL_CLS, LIST_ROW_CLS } from "./form-styles";

const LANG_SENTINEL = "__none__";

const schema = z.object({
  language: z
    .string()
    .min(1, "Language is required")
    .refine((v) => v !== LANG_SENTINEL, "Select a language"),
  starterCode: z.string(),
  referenceSolution: z.string(),
  timeLimitMs: z.string().superRefine((val, ctx) => {
    if (val.trim() === "") return;
    const n = Number(val);
    if (!Number.isInteger(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a whole number" });
    } else if (n < 100) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Minimum is 100 ms" });
    }
  }),
  memoryLimitMb: z.string().superRefine((val, ctx) => {
    if (val.trim() === "") return;
    const n = Number(val);
    if (!Number.isInteger(n)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Must be a whole number" });
    } else if (n < 16) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Minimum is 16 MB" });
    }
  }),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  language: LANG_SENTINEL,
  starterCode: "",
  referenceSolution: "",
  timeLimitMs: "",
  memoryLimitMb: "",
};

function langToValues(l: ProblemLanguage): Values {
  return {
    language: l.language,
    starterCode: l.starterCode ?? "",
    referenceSolution: l.referenceSolution ?? "",
    timeLimitMs: l.timeLimitMs !== null ? String(l.timeLimitMs) : "",
    memoryLimitMb: l.memoryLimitMb !== null ? String(l.memoryLimitMb) : "",
  };
}

interface LangFormProps {
  problemId: string;
  initial?: ProblemLanguage;
  availableLanguages: LanguageOption[];
  onDone: () => void;
}

function LangForm({ problemId, initial, availableLanguages, onDone }: LangFormProps) {
  const upsert = useUpsertLanguage(problemId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial !== undefined ? langToValues(initial) : defaults,
  });

  const isEditing = initial !== undefined;
  const selectedLanguage = form.watch("language");
  const template =
    availableLanguages.find((l) => l.key === selectedLanguage)?.starterTemplate ??
    "";

  async function handleSubmit(values: Values) {
    const timeLimitMs =
      values.timeLimitMs.trim() !== "" ? parseInt(values.timeLimitMs, 10) : undefined;
    const memoryLimitMb =
      values.memoryLimitMb.trim() !== "" ? parseInt(values.memoryLimitMb, 10) : undefined;

    try {
      await upsert.mutateAsync({
        language: values.language,
        starterCode: values.starterCode.trim() !== "" ? values.starterCode.trim() : undefined,
        referenceSolution:
          values.referenceSolution.trim() !== ""
            ? values.referenceSolution.trim()
            : undefined,
        timeLimitMs: Number.isNaN(timeLimitMs) ? undefined : timeLimitMs,
        memoryLimitMb: Number.isNaN(memoryLimitMb) ? undefined : memoryLimitMb,
      });
      onDone();
    } catch (err) {
      const apiError = getApiError(err, "Failed to save language");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className={FORM_PANEL_CLS}>
        <FormField
          control={form.control}
          name="language"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Language</FormLabel>
              {isEditing ? (
                <p className="text-sm font-medium">{initial.language}</p>
              ) : (
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className={FIELD_CLS}>
                      <SelectValue placeholder="Select language" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value={LANG_SENTINEL}>Select a language</SelectItem>
                    {availableLanguages.map((l) => (
                      <SelectItem key={l.key} value={l.key}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="starterCode"
          render={({ field }) => (
            <FormItem>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <FormLabel className={LABEL_CLS}>
                  Starter code (optional)
                </FormLabel>
                {template !== "" && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => field.onChange(template)}
                  >
                    Insert stdin/stdout skeleton
                  </Button>
                )}
              </div>
              <FormControl>
                <Textarea
                  {...field}
                  rows={5}
                  className="resize-y font-mono text-xs"
                  placeholder={
                    template !== ""
                      ? template
                      : "starter code shown to learners"
                  }
                />
              </FormControl>
              <p className="text-xs text-muted-foreground">
                The judge pipes the whole test-case input into stdin and diffs
                stdout against the expected output, so starter code must read
                stdin and write stdout. Leave this blank to hand learners the
                standard skeleton for the language.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="referenceSolution"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Reference solution (optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={5}
                  className="resize-y font-mono text-xs"
                  placeholder="// reference solution used for validation"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="timeLimitMs"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Time limit (ms)</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} inputMode="numeric" placeholder="2000" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="memoryLimitMb"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Memory limit (MB)</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} inputMode="numeric" placeholder="256" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-9" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" className="h-9" disabled={upsert.isLoading}>
            {upsert.isLoading ? "Saving…" : "Save language"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function LanguagesSection({
  problem,
  readOnly = false,
}: {
  problem: ProblemDetail;
  readOnly?: boolean;
}) {
  const { data: availableLanguages, isLoading } = useCodingLanguages();
  const [addingNew, setAddingNew] = useState(false);
  const [editingLang, setEditingLang] = useState<string | null>(null);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading languages…</p>;
  }

  const langs = availableLanguages ?? [];

  if (langs.length === 0) {
    return (
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          No languages are configured. Go to <strong>Settings</strong> to add supported
          coding languages before authoring starter code.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Configure starter code and reference solutions for each language you want to
        support for this problem.
      </p>

      <div className="flex items-center justify-between gap-2">
        <p className={LABEL_CLS}>Languages ({problem.languages.length})</p>
        {!readOnly && !addingNew && (
          <Button
            size="icon"
            variant="ghost"
            className="size-9 shrink-0"
            aria-label="Add language"
            title="Add language"
            onClick={() => setAddingNew(true)}
          >
            <Plus />
          </Button>
        )}
      </div>

      {problem.languages.length === 0 && !addingNew ? (
        <p className="text-xs text-muted-foreground">
          No languages configured yet. Use + to add the first one.
        </p>
      ) : (
        <div className="space-y-2">
          {problem.languages.map((l) =>
            editingLang === l.language ? (
              <LangForm
                key={l.language}
                problemId={problem.problemId}
                initial={l}
                availableLanguages={langs}
                onDone={() => setEditingLang(null)}
              />
            ) : (
              <div key={l.language} className={LIST_ROW_CLS}>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-sm font-semibold">{l.language}</p>
                  <div className="flex gap-4 text-xs text-muted-foreground">
                    {l.timeLimitMs !== null && (
                      <span>{l.timeLimitMs}ms limit</span>
                    )}
                    {l.memoryLimitMb !== null && (
                      <span>{l.memoryLimitMb}MB memory</span>
                    )}
                    {l.starterCode !== null && <span>Has starter code</span>}
                    {l.referenceSolution !== null && <span>Has reference solution</span>}
                  </div>
                </div>
                {!readOnly && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    aria-label={`Edit ${l.language}`}
                    onClick={() => setEditingLang(l.language)}
                  >
                    <Pencil />
                  </Button>
                )}
              </div>
            ),
          )}
        </div>
      )}

      {!readOnly && addingNew && (
        <LangForm
          problemId={problem.problemId}
          availableLanguages={langs}
          onDone={() => setAddingNew(false)}
        />
      )}
    </div>
  );
}
