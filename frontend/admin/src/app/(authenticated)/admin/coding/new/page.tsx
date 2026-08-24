"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import type { FieldPath } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { PageLayout } from "@/components/layout/page-layout";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { getApiError } from "@/lib/api/errors";
import { BlockEditor } from "@/features/coding/components/block-editor";
import { useCreateProblem } from "@/features/coding/hooks/use-coding";
import type { ContentBlock, ProblemKind } from "@/features/coding/types";

const DIFFICULTY_SENTINEL = "__none__";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers and hyphens only"),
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

const FIELD_CLS = "h-8 text-xs";
const LABEL_CLS = "text-xs font-medium";

export default function NewCodingProblemPage() {
  const router = useRouter();
  const create = useCreateProblem();

  const [statement, setStatement] = useState<ContentBlock[]>([
    { type: "TEXT", text: "" },
  ]);
  const [constraints, setConstraints] = useState<ContentBlock[]>([]);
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
    const nonEmptyStatement = statement.filter((b) =>
      b.type === "TEXT" ? b.text.trim() !== "" : b.type === "CODE" ? b.code.trim() !== "" : true,
    );
    if (nonEmptyStatement.length === 0) {
      setStatementError("Statement must have at least one block with content.");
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
        statement: nonEmptyStatement,
        constraints: constraints.filter((b) =>
          b.type === "TEXT" ? b.text.trim() !== "" : b.type === "CODE" ? b.code.trim() !== "" : true,
        ),
      });
      toast.success("Problem created");
      router.push(`/admin/coding/${problem.problemId}/edit`);
    } catch (err) {
      const apiError = getApiError(err, "Failed to create problem");
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
    }
  }

  return (
    <PageLayout
      header="New coding problem"
      actions={
        <Button variant="ghost" size="sm" asChild className="gap-1.5">
          <Link href="/admin/coding">
            <ArrowLeft className="size-3.5" />
            Back to problems
          </Link>
        </Button>
      }
    >
      <div className="max-w-2xl space-y-4">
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
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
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
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="kind"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className={LABEL_CLS}>Kind</FormLabel>
                        <Select value={field.value} onValueChange={field.onChange}>
                          <FormControl>
                            <SelectTrigger className="h-8 text-xs">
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
                            <SelectTrigger className="h-8 text-xs">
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
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Statement</CardTitle>
              </CardHeader>
              <CardContent>
                <BlockEditor
                  value={statement}
                  onChange={(blocks) => {
                    setStatement(blocks);
                    setStatementError(null);
                  }}
                  disabled={create.isLoading}
                />
                {statementError !== null && (
                  <p className="mt-2 text-xs text-destructive">{statementError}</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Constraints</CardTitle>
              </CardHeader>
              <CardContent>
                <BlockEditor
                  value={constraints}
                  onChange={setConstraints}
                  disabled={create.isLoading}
                />
              </CardContent>
            </Card>

            <Separator />

            <div className="flex justify-end">
              <Button type="submit" disabled={create.isLoading}>
                {create.isLoading ? "Creating…" : "Create problem"}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </PageLayout>
  );
}
