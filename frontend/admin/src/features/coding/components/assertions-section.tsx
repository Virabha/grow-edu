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
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { useUpsertAssertion } from "../hooks/use-coding";
import type { BlockVisibility, ProblemAssertion, ProblemDetail } from "../types";

const schema = z.object({
  visibility: z.enum(["VISIBLE", "HIDDEN"]),
  description: z.string().min(1, "Description is required"),
  script: z.string().min(1, "Script is required"),
});

type Values = z.infer<typeof schema>;

const FIELD_CLS = "text-xs";
const LABEL_CLS = "text-xs font-medium";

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
      toast.error(getApiError(err, "Failed to save assertion").message);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-3 p-3 rounded-lg border border-border bg-muted/20">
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
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={LABEL_CLS}>Description</FormLabel>
              <FormControl>
                <Input
                  {...field}
                  className={`h-8 ${FIELD_CLS}`}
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
                  className="font-mono text-xs resize-y"
                  placeholder={"const btn = document.querySelector('button');\nassert(btn !== null, 'button element exists');"}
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
            {upsert.isPending ? "Saving…" : "Save assertion"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function AssertionsSection({ problem }: { problem: ProblemDetail }) {
  const [addingNew, setAddingNew] = useState(false);
  const [editingOrdinal, setEditingOrdinal] = useState<number | null>(null);

  const nextOrdinal = problem.assertions.length + 1;

  return (
    <div className="space-y-4 max-w-2xl">
      <p className="text-xs text-muted-foreground">
        Assertions are JavaScript snippets that run against the submitted frontend code.
        A <strong>Frontend</strong> problem needs at least one assertion to publish.
      </p>

      {problem.assertions.length === 0 ? (
        <p className="text-sm text-muted-foreground">No assertions yet.</p>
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
              <div
                key={a.ordinal}
                className="flex items-start gap-3 rounded-lg border border-border bg-card p-3"
              >
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold">#{a.ordinal}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {a.visibility}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium">{a.description}</p>
                  <pre className="text-xs font-mono bg-muted rounded px-2 py-1 overflow-x-auto whitespace-pre-wrap break-all">
                    {a.script}
                  </pre>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditingOrdinal(a.ordinal)}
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
          <AssertionForm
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
          Add assertion
        </Button>
      )}
    </div>
  );
}
