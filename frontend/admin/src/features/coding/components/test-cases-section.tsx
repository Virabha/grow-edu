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
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { useUpsertCase } from "../hooks/use-coding";
import type { BlockVisibility, ProblemCase, ProblemDetail } from "../types";

const schema = z.object({
  visibility: z.enum(["VISIBLE", "HIDDEN"]),
  input: z.string().min(1, "Input is required"),
  expectedOutput: z.string().min(1, "Expected output is required"),
  explanation: z.string(),
});

type Values = z.infer<typeof schema>;

const LABEL_CLS = "text-xs font-medium";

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
      toast.error(getApiError(err, "Failed to save test case").message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3 p-3 rounded-lg border border-border bg-muted/20">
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
                  <SelectTrigger className="h-8 text-xs">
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
                  className="font-mono text-xs resize-y"
                  placeholder="[2,7,11,15]\n9"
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
                  className="font-mono text-xs resize-y"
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
                  className="text-xs resize-y"
                  placeholder="nums[0] + nums[1] = 9"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2 justify-end">
          <Button type="button" variant="outline" size="sm" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={upsert.isPending}>
            {upsert.isPending ? "Saving…" : "Save test case"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function TestCasesSection({ problem }: { problem: ProblemDetail }) {
  const [addingNew, setAddingNew] = useState(false);
  const [editingOrdinal, setEditingOrdinal] = useState<number | null>(null);

  const nextOrdinal = problem.cases.length + 1;

  return (
    <div className="space-y-4 max-w-2xl">
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>Code execution not configured.</strong> You can author test cases here;
          validation requires CODE_EXECUTION_URL and CODE_EXECUTION_TOKEN in backend/.env —
          run bash infra/judge0-up.sh (needs Docker) for Judge0, or build services/executor
          with CODE_EXECUTION_PROVIDER=http.
        </AlertDescription>
      </Alert>

      {problem.cases.length === 0 ? (
        <p className="text-sm text-muted-foreground">No test cases yet.</p>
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
              <div
                key={c.ordinal}
                className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">#{c.ordinal}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {c.visibility}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Input</p>
                      <pre className="text-xs font-mono bg-muted rounded px-2 py-1 whitespace-pre-wrap break-all">{c.input}</pre>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Expected output</p>
                      <pre className="text-xs font-mono bg-muted rounded px-2 py-1 whitespace-pre-wrap break-all">{c.expectedOutput}</pre>
                    </div>
                  </div>
                  {c.explanation !== null && (
                    <p className="text-xs text-muted-foreground">{c.explanation}</p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingOrdinal(c.ordinal)}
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
          <CaseForm
            ordinal={nextOrdinal}
            problemId={problem.problemId}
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
          Add test case
        </Button>
      )}
    </div>
  );
}
