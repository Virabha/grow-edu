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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Pencil, Plus } from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import { useExecutionStatus, useUpsertCase } from "../hooks/use-coding";
import type { BlockVisibility, ProblemCase, ProblemDetail } from "../types";
import { FIELD_CLS, FORM_PANEL_CLS, LABEL_CLS, LIST_ROW_CLS } from "./form-styles";

const schema = z.object({
  visibility: z.enum(["VISIBLE", "HIDDEN"]),
  input: z.string().min(1, "Input is required"),
  expectedOutput: z.string().min(1, "Expected output is required"),
  explanation: z.string(),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  visibility: "VISIBLE",
  input: "",
  expectedOutput: "",
  explanation: "",
};

function caseToValues(c: ProblemCase): Values {
  return {
    visibility: c.visibility,
    input: c.input,
    expectedOutput: c.expectedOutput,
    explanation: c.explanation ?? "",
  };
}

function ExecutionStatusNotice() {
  const { data: status, isError } = useExecutionStatus();

  if (isError || status === undefined) return null;
  if (status.configured && status.reachable === true) return null;

  return (
    <Alert>
      <AlertTriangle className="h-4 w-4" />
      <AlertDescription>
        <strong>
          {status.configured
            ? "Execution service unreachable."
            : "Code execution not configured."}
        </strong>{" "}
        You can author test cases here, but validating and publishing an
        algorithmic problem needs a working executor. {status.detail}
      </AlertDescription>
    </Alert>
  );
}

interface CaseFormProps {
  ordinal: number;
  initial?: ProblemCase;
  problemId: string;
  onDone: () => void;
}

function CaseForm({ ordinal, initial, problemId, onDone }: CaseFormProps) {
  const upsert = useUpsertCase(problemId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: initial !== undefined ? caseToValues(initial) : defaults,
  });

  async function handleSubmit(values: Values) {
    try {
      await upsert.mutateAsync({
        ordinal,
        visibility: values.visibility as BlockVisibility,
        input: values.input,
        expectedOutput: values.expectedOutput,
        explanation: values.explanation.trim() !== "" ? values.explanation.trim() : undefined,
      });
      onDone();
    } catch (err) {
      const apiError = getApiError(err, "Failed to save test case");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className={FORM_PANEL_CLS}>
        <p className="text-xs font-semibold text-muted-foreground">
          Test case #{ordinal}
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
          name="input"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Input</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={3}
                  className="resize-y font-mono text-xs"
                  placeholder={"[2,7,11,15]\n9"}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="expectedOutput"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Expected output</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={2}
                  className="resize-y font-mono text-xs"
                  placeholder="[0,1]"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="explanation"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Explanation (optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  rows={2}
                  className="resize-y text-xs"
                  placeholder="nums[0] + nums[1] = 9"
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
            {upsert.isLoading ? "Saving…" : "Save test case"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function TestCasesSection({
  problem,
  readOnly = false,
}: {
  problem: ProblemDetail;
  readOnly?: boolean;
}) {
  const [addingNew, setAddingNew] = useState(false);
  const [editingOrdinal, setEditingOrdinal] = useState<number | null>(null);

  const nextOrdinal = problem.cases.length + 1;

  return (
    <div className="space-y-4">
      <ExecutionStatusNotice />

      <div className="flex items-center justify-between gap-2">
        <p className={LABEL_CLS}>Test cases ({problem.cases.length})</p>
        {!readOnly && !addingNew && (
          <Button
            size="icon"
            variant="ghost"
            className="size-9 shrink-0"
            aria-label="Add test case"
            title="Add test case"
            onClick={() => setAddingNew(true)}
          >
            <Plus />
          </Button>
        )}
      </div>

      {problem.cases.length === 0 && !addingNew ? (
        <p className="text-xs text-muted-foreground">
          No test cases yet. Use + to add the first one.
        </p>
      ) : (
        <div className="space-y-2">
          {problem.cases.map((c) =>
            editingOrdinal === c.ordinal ? (
              <CaseForm
                key={c.ordinal}
                ordinal={c.ordinal}
                initial={c}
                problemId={problem.problemId}
                onDone={() => setEditingOrdinal(null)}
              />
            ) : (
              <div key={c.ordinal} className={LIST_ROW_CLS}>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">#{c.ordinal}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {c.visibility}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Input
                      </p>
                      <pre className="whitespace-pre-wrap break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                        {c.input}
                      </pre>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                        Expected output
                      </p>
                      <pre className="whitespace-pre-wrap break-all rounded-md bg-muted px-2 py-1 font-mono text-xs">
                        {c.expectedOutput}
                      </pre>
                    </div>
                  </div>
                  {c.explanation !== null && (
                    <p className="text-xs text-muted-foreground">{c.explanation}</p>
                  )}
                </div>
                {!readOnly && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9 shrink-0"
                    aria-label={`Edit test case ${c.ordinal}`}
                    onClick={() => setEditingOrdinal(c.ordinal)}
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
        <CaseForm
          ordinal={nextOrdinal}
          problemId={problem.problemId}
          onDone={() => setAddingNew(false)}
        />
      )}
    </div>
  );
}
