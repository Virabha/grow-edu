"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { uploadFile } from "@/lib/api/upload";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import {
  EMPTY_RICH_DOCUMENT,
  isEmptyRichDocument,
  type RichNode,
} from "@/lib/rich-document";
import { useCreateProblem } from "../hooks/use-coding";
import type { ProblemKind } from "../types";
import { FIELD_CLS, LABEL_CLS } from "./form-styles";

const DIFFICULTY_SENTINEL = "__none__";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug must be lowercase letters, numbers and hyphens only",
    ),
  kind: z.enum(["FRONTEND", "ALGORITHMIC"]),
  difficulty: z.string(),
});

type Values = z.infer<typeof schema>;

function slugify(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function CreateProblemForm({
  onCreated,
}: {
  onCreated?: (problemId: string) => void;
}) {
  const router = useRouter();
  const create = useCreateProblem();
  const [tab, setTab] = useState("details");

  const [statement, setStatement] = useState<RichNode[]>(EMPTY_RICH_DOCUMENT);
  const [constraints, setConstraints] =
    useState<RichNode[]>(EMPTY_RICH_DOCUMENT);
  const [statementError, setStatementError] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: "",
      slug: "",
      kind: "FRONTEND",
      difficulty: DIFFICULTY_SENTINEL,
    },
  });

  const kind = form.watch("kind") as ProblemKind;
  const titleValue = form.watch("title");

  useEffect(() => {
    const slug = slugify(titleValue);
    form.setValue("slug", slug, { shouldValidate: false });
  }, [titleValue, form]);

  async function handleSubmit(values: Values) {
    if (isEmptyRichDocument(statement)) {
      setStatementError("Write the problem statement before creating it.");
      setTab("statement");
      return;
    }
    setStatementError(null);

    const difficultyNum =
      values.difficulty !== DIFFICULTY_SENTINEL
        ? parseInt(values.difficulty, 10)
        : undefined;

    try {
      const problem = await create.mutateAsync({
        title: values.title.trim(),
        slug: values.slug.trim(),
        kind: values.kind as ProblemKind,
        difficulty: difficultyNum,
        statement,
        constraints: isEmptyRichDocument(constraints) ? [] : constraints,
      });
      toast.success("Problem created");
      if (onCreated) {
        onCreated(problem.problemId);
      } else {
        router.push(`/admin/coding/${problem.problemId}/edit`);
      }
    } catch (err) {
      const apiError = getApiError(err, "Failed to create problem");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)}>
        <Tabs id="admin-coding-create" value={tab} onValueChange={setTab} className="w-full">
          <div className="border-b border-border px-4 pt-3 sm:px-5">
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-transparent p-0">
              <TabsTrigger value="details" className="h-9">
                Details
              </TabsTrigger>
              <TabsTrigger value="statement" className="h-9">
                Statement
              </TabsTrigger>
              <TabsTrigger value="constraints" className="h-9">
                Constraints
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="p-4 sm:p-5">
            <TabsContent value="details" className="mt-0 space-y-4">
              {kind === "ALGORITHMIC" && (
                <Alert>
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Code execution not configured.</strong> Validation
                    and publishing require CODE_EXECUTION_URL and
                    CODE_EXECUTION_TOKEN in backend/.env — run bash
                    infra/judge0-up.sh (needs Docker) for Judge0, or build
                    services/executor with CODE_EXECUTION_PROVIDER=http.
                  </AlertDescription>
                </Alert>
              )}
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className={LABEL_CLS}>Title</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        className={FIELD_CLS}
                        placeholder="Two Sum"
                      />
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
                      <Input
                        {...field}
                        className={FIELD_CLS}
                        placeholder="two-sum"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="kind"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className={LABEL_CLS}>Kind</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className={FIELD_CLS}>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="FRONTEND">Frontend</SelectItem>
                          <SelectItem value="ALGORITHMIC">
                            Algorithmic
                          </SelectItem>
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
                      <FormLabel className={LABEL_CLS}>
                        Difficulty (1–10)
                      </FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className={FIELD_CLS}>
                            <SelectValue placeholder="None" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value={DIFFICULTY_SENTINEL}>
                            None
                          </SelectItem>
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
            </TabsContent>

            <TabsContent value="statement" className="mt-0 space-y-4">
              <RichEditor
                value={statement}
                placeholder="What the learner has to build or work out, with any worked examples."
                disabled={create.isLoading}
                uploadImage={(file) => uploadFile(file, "misc")}
                onChange={(next) => {
                  setStatement(next);
                  setStatementError(null);
                }}
              />
              {statementError !== null && (
                <p role="alert" className="text-xs text-destructive">
                  {statementError}
                </p>
              )}
            </TabsContent>

            <TabsContent value="constraints" className="mt-0 space-y-4">
              <RichEditor
                value={constraints}
                placeholder="Input ranges, time and memory limits, and anything the solution may not use."
                disabled={create.isLoading}
                uploadImage={(file) => uploadFile(file, "misc")}
                onChange={setConstraints}
              />
            </TabsContent>
          </div>
        </Tabs>

        <div className="sticky bottom-0 flex justify-end border-t border-border bg-card px-4 py-3 sm:px-5">
          <Button type="submit" className="h-9" disabled={create.isLoading}>
            {create.isLoading ? "Creating…" : "Create problem"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
