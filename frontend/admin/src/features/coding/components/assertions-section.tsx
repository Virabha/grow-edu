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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Plus } from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import { useUpsertAssertion } from "../hooks/use-coding";
import type { BlockVisibility, ProblemAssertion, ProblemDetail } from "../types";
import { FIELD_CLS, FORM_PANEL_CLS, LABEL_CLS, LIST_ROW_CLS } from "./form-styles";

const schema = z.object({
  visibility: z.enum(["VISIBLE", "HIDDEN"]),
  description: z.string().min(1, "Description is required"),
  script: z.string().min(1, "Script is required"),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  visibility: "VISIBLE",
  description: "",
  script: "",
};

function assertionToValues(a: ProblemAssertion): Values {
  return {
    visibility: a.visibility,
    description: a.description,
    script: a.script,
  };
}

interface AssertionFormProps {
  ordinal: number;
  initial?: ProblemAssertion;
  problemId: string;
  onDone: () => void;
}

function AssertionForm({ ordinal, initial, problemId, onDone }: AssertionFormProps) {
  const upsert = useUpsertAssertion(problemId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial !== undefined ? assertionToValues(initial) : defaults,
  });

  async function handleSubmit(values: Values) {
    try {
      await upsert.mutateAsync({
        ordinal,
        visibility: values.visibility as BlockVisibility,
        description: values.description.trim(),
        script: values.script.trim(),
      });
      onDone();
    } catch (err) {
      const apiError = getApiError(err, "Failed to save assertion");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className={FORM_PANEL_CLS}>
        <p className="text-xs font-semibold text-muted-foreground">
          Assertion #{ordinal}
        </p>
        <FormField
          control={form.control}
          name="visibility"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Visibility</FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger className={FIELD_CLS}>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="VISIBLE">Visible</SelectItem>
                  <SelectItem value="HIDDEN">Hidden</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Description</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  className={FIELD_CLS}
                  placeholder="The component renders a button"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="script"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Script (JavaScript)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={5}
                  className="resize-y font-mono text-xs"
                  placeholder={"const btn = document.querySelector('button');\nassert(btn !== null, 'button element exists');"}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-9" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" className="h-9" disabled={upsert.isLoading}>
            {upsert.isLoading ? "Saving…" : "Save assertion"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function AssertionsSection({
  problem,
  readOnly = false,
}: {
  problem: ProblemDetail;
  readOnly?: boolean;
}) {
  const [addingNew, setAddingNew] = useState(false);
  const [editingOrdinal, setEditingOrdinal] = useState<number | null>(null);

  const nextOrdinal = problem.assertions.length + 1;

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        Assertions are JavaScript snippets that run against the submitted frontend code.
        A <strong>Frontend</strong> problem needs at least one assertion to publish.
      </p>

      <div className="flex items-center justify-between gap-2">
        <p className={LABEL_CLS}>
          Assertions ({problem.assertions.length})
        </p>
        {!readOnly && !addingNew && (
          <Button
            size="icon"
            variant="ghost"
            className="size-9 shrink-0"
            aria-label="Add assertion"
            title="Add assertion"
            onClick={() => setAddingNew(true)}
          >
            <Plus />
          </Button>
        )}
      </div>

      {problem.assertions.length === 0 && !addingNew ? (
        <p className="text-xs text-muted-foreground">
          No assertions yet. Use + to add the first one.
        </p>
      ) : (
        <div className="space-y-2">
          {problem.assertions.map((a) =>
            editingOrdinal === a.ordinal ? (
              <AssertionForm
                key={a.ordinal}
                ordinal={a.ordinal}
                initial={a}
                problemId={problem.problemId}
                onDone={() => setEditingOrdinal(null)}
              />
            ) : (
              <div key={a.ordinal} className={LIST_ROW_CLS}>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">#{a.ordinal}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {a.visibility}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium">{a.description}</p>
                  <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                    {a.script}
                  </pre>
                </div>
                {!readOnly && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    aria-label={`Edit assertion ${a.ordinal}`}
                    onClick={() => setEditingOrdinal(a.ordinal)}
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
        <AssertionForm
          ordinal={nextOrdinal}
          problemId={problem.problemId}
          onDone={() => setAddingNew(false)}
        />
      )}
    </div>
  );
}
