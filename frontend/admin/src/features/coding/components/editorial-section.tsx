"use client";

import { useEffect, useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { uploadFile } from "@/lib/api/upload";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import {
  EMPTY_RICH_DOCUMENT,
  isEmptyRichDocument,
  type RichNode,
} from "@/lib/rich-document";
import { useUpsertEditorial } from "../hooks/use-coding";
import type { ProblemDetail } from "../types";
import { FIELD_CLS, LABEL_CLS } from "./form-styles";

const schema = z.object({
  modelSolution: z.string().min(1, "Model solution is required"),
  modelSolutionLanguage: z.string().min(1, "Language is required"),
  timeComplexity: z.string().min(1, "Time complexity is required"),
  spaceComplexity: z.string().min(1, "Space complexity is required"),
});

type Values = z.infer<typeof schema>;

function getDefaults(problem: ProblemDetail): Values {
  const ed = problem.editorial;
  return {
    modelSolution: ed?.modelSolution ?? "",
    modelSolutionLanguage: ed?.modelSolutionLanguage ?? "",
    timeComplexity: ed?.timeComplexity ?? "",
    spaceComplexity: ed?.spaceComplexity ?? "",
  };
}

function initialBody(problem: ProblemDetail): RichNode[] {
  const rich = problem.editorial?.bodyRich;
  return rich && rich.length > 0 ? rich : EMPTY_RICH_DOCUMENT;
}

export function EditorialSection({ problem }: { problem: ProblemDetail }) {
  const upsert = useUpsertEditorial(problem.problemId);
  const [body, setBody] = useState<RichNode[]>(() => initialBody(problem));
  const [bodyError, setBodyError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: getDefaults(problem),
  });

  useEffect(() => {
    form.reset(getDefaults(problem));
    setBody(initialBody(problem));
  }, [problem, form]);

  async function handleSubmit(values: Values) {
    if (isEmptyRichDocument(body)) {
      setBodyError("Write the editorial before saving it.");
      return;
    }
    setBodyError(null);

    try {
      await upsert.mutateAsync({
        modelSolution: values.modelSolution.trim(),
        modelSolutionLanguage: values.modelSolutionLanguage.trim(),
        timeComplexity: values.timeComplexity.trim(),
        spaceComplexity: values.spaceComplexity.trim(),
        body,
      });
      toast.success("Editorial saved");
    } catch (err) {
      toast.error(getApiError(err, "Failed to save editorial").message);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        A <strong>Frontend</strong> problem requires an editorial to publish.
        The model solution is not shown to learners until they complete the problem.
      </p>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="modelSolutionLanguage"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Model solution language</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className={FIELD_CLS}
                      placeholder="javascript"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="timeComplexity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={LABEL_CLS}>Time complexity</FormLabel>
                  <FormControl>
                    <Input {...field} className={FIELD_CLS} placeholder="O(n)" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="spaceComplexity"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Space complexity</FormLabel>
                <FormControl>
                  <Input {...field} className={FIELD_CLS} placeholder="O(1)" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="modelSolution"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={LABEL_CLS}>Model solution (code)</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={8}
                    className="resize-y font-mono text-xs"
                    placeholder="// full model solution"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Separator />
          <div>
            <p className={LABEL_CLS}>Editorial body</p>
            <div className="mt-2">
              <RichEditor
                value={body}
                placeholder="Walk through the approach, then the reasoning behind the model solution."
                disabled={upsert.isLoading}
                uploadImage={(file) => uploadFile(file, "misc")}
                onChange={(next) => {
                  setBody(next);
                  setBodyError(null);
                }}
              />
            </div>
            {bodyError !== null && (
              <p role="alert" className="mt-2 text-xs text-destructive">
                {bodyError}
              </p>
            )}
          </div>
          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" className="h-9" disabled={upsert.isLoading}>
              {upsert.isLoading ? "Saving…" : "Save editorial"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
