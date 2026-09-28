"use client";

import { useEffect } from "react";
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
import { AlertTriangle } from "lucide-react";
import { getApiError } from "@/lib/api/errors";
import { useUpdateProblem } from "../hooks/use-coding";
import type { ProblemDetail, ProblemKind } from "../types";
import { FIELD_CLS, LABEL_CLS } from "./form-styles";

const DIFFICULTY_SENTINEL = "__none__";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers and hyphens only"),
  kind: z.enum(["FRONTEND", "ALGORITHMIC"]),
  difficulty: z.string(),
});

type Values = z.infer<typeof schema>;

function problemToValues(p: ProblemDetail): Values {
  return {
    title: p.title,
    slug: p.slug,
    kind: p.kind,
    difficulty: p.difficulty !== null ? String(p.difficulty) : DIFFICULTY_SENTINEL,
  };
}

export function DetailsSection({
  problem,
  readOnly = false,
}: {
  problem: ProblemDetail;
  readOnly?: boolean;
}) {
  const update = useUpdateProblem(problem.problemId);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: problemToValues(problem),
  });

  useEffect(() => {
    form.reset(problemToValues(problem));
  }, [problem, form]);

  const kind = form.watch("kind") as ProblemKind;

  async function handleSubmit(values: Values) {
    const difficultyNum =
      values.difficulty !== DIFFICULTY_SENTINEL
        ? parseInt(values.difficulty, 10)
        : undefined;
    try {
      await update.mutateAsync({
        title: values.title.trim(),
        slug: values.slug.trim(),
        kind: values.kind as ProblemKind,
        difficulty: difficultyNum,
      });
    } catch (err) {
      const apiError = getApiError(err, "Failed to save details");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <div className="space-y-4">
      {kind === "ALGORITHMIC" && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Code execution not configured.</strong> Validation and publishing
            require CODE_EXECUTION_URL and CODE_EXECUTION_TOKEN in backend/.env — run
            bash infra/judge0-up.sh (needs Docker) for Judge0, or build
            services/executor with CODE_EXECUTION_PROVIDER=http.
          </AlertDescription>
        </Alert>
      )}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Title</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} placeholder="Two Sum" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Slug</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} placeholder="two-sum" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="kind"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Kind</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className={FIELD_CLS}>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="FRONTEND">Frontend</SelectItem>
                      <SelectItem value="ALGORITHMIC">Algorithmic</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="difficulty"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Difficulty (1–10)</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className={FIELD_CLS}>
                        <SelectValue placeholder="None" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={DIFFICULTY_SENTINEL}>None</SelectItem>
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" className="h-9" disabled={update.isLoading || readOnly}>
              {update.isLoading ? "Saving…" : "Save details"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
