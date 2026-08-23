"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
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
import { Separator } from "@/components/ui/separator";
import { Info, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { useCodingLanguages, useUpsertLanguage } from "../hooks/use-coding";
import type { ProblemDetail, ProblemLanguage } from "../types";

const LANG_SENTINEL = "__none__";

const schema = z.object({
  language: z
    .string()
    .min(1, "Language is required")
    .refine((v) => v !== LANG_SENTINEL, "Select a language"),
  starterCode: z.string(),
  referenceSolution: z.string(),
  timeLimitMs: z.string(),
  memoryLimitMb: z.string(),
});

type Values = z.infer<typeof schema>;

const LABEL_CLS = "text-xs font-medium";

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
  availableLanguages: Array<{ key: string; label: string }>;
  onDone: () => void;
}

function LangForm({ problemId, initial, availableLanguages, onDone }: LangFormProps) {
  const upsert = useUpsertLanguage(problemId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial !== undefined ? langToValues(initial) : defaults,
  });

  const isEditing = initial !== undefined;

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
      toast.error(getApiError(err, "Failed to save language").message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3 p-3 rounded-lg border border-border bg-muted/20">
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
                    <SelectTrigger className="h-8 text-xs">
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
              <FormLabel className={LABEL_CLS}>Starter code (optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={5}
                  className="font-mono text-xs resize-y"
                  placeholder="// starter code shown to learners"
                />
              </FormControl>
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
                  className="font-mono text-xs resize-y"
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
                  <Input {...field} className="h-8 text-xs" type="number" min={0} placeholder="2000" />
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
                  <Input {...field} className="h-8 text-xs" type="number" min={0} placeholder="256" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" size="sm" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={upsert.isPending}>
            {upsert.isPending ? "Saving…" : "Save language"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function LanguagesSection({ problem }: { problem: ProblemDetail }) {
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
    <div className="space-y-4 max-w-2xl">
      <p className="text-xs text-muted-foreground">
        Configure starter code and reference solutions for each language you want to
        support for this problem.
      </p>

      {problem.languages.length === 0 ? (
        <p className="text-sm text-muted-foreground">No languages configured yet.</p>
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
              <div
                key={l.language}
                className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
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
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingLang(l.language)}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
              </div>
            ),
          )}
        </div>
      )}

      {addingNew ? (
        <>
          <Separator />
          <LangForm
            problemId={problem.problemId}
            availableLanguages={langs}
            onDone={() => setAddingNew(false)}
          />
        </>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => setAddingNew(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add language
        </Button>
      )}
    </div>
  );
}
