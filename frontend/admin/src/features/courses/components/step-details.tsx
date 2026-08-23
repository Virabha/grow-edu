"use client";

import * as React from "react";
import { useCallback, useEffect } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThumbnailUpload } from "@/components/ui/thumbnail-upload";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useCategories } from "@/lib/hooks/use-data";
import { useCreateBatch, useUpdateBatch } from "@/features/batches/hooks/use-batches";
import type { Batch } from "@/features/batches/types";
import { getApiError } from "@/lib/api/errors";
import { COURSE_LEVELS } from "../types";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  shortDescription: z.string().max(200, "Keep this under 200 characters").optional(),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  language: z.string().min(1, "Language is required"),
  level: z.string().optional(),
  thumbnail: z.string().optional(),
});

type Values = z.infer<typeof schema>;

function slugify(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

interface StepDetailsProps {
  batch: Batch | null;
  onCreated: (batch: Batch) => void;
  onNext: () => void;
}

const NO_SELECTION = "__none__";

export function StepDetails({ batch, onCreated, onNext }: StepDetailsProps) {
  const isEditing = !!batch;
  const createBatch = useCreateBatch();
  const updateBatch = useUpdateBatch();
  const { data: categories = [] } = useCategories();

  const [thumbnailPreview, setThumbnailPreview] =
    React.useState<string | null>(batch?.thumbnail ?? null);

  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: batch?.title ?? "",
      slug: batch?.slug ?? "",
      shortDescription: batch?.shortDescription ?? "",
      description: batch?.description ?? "",
      categoryId: batch?.categoryId ?? "",
      language: batch?.language ?? "English",
      level: batch?.targetExam ?? "",
      thumbnail: batch?.thumbnail ?? "",
    },
  });

  const titleValue = form.watch("title");
  const shortDescValue = form.watch("shortDescription") ?? "";

  useEffect(() => {
    if (!isEditing && titleValue) {
      form.setValue("slug", slugify(titleValue), { shouldValidate: false });
    }
  }, [titleValue, isEditing, form]);

  useEffect(() => {
    if (batch) {
      form.reset({
        title: batch.title,
        slug: batch.slug,
        shortDescription: batch.shortDescription ?? "",
        description: batch.description ?? "",
        categoryId: batch.categoryId ?? "",
        language: batch.language,
        level: batch.targetExam ?? "",
        thumbnail: batch.thumbnail ?? "",
      });
      setThumbnailPreview(batch.thumbnail ?? null);
    }
  }, [batch, form]);

  const isPending = createBatch.isPending || updateBatch.isPending;

  const onSubmit = useCallback(
    async (values: Values) => {
      try {
        const now = new Date();
        const oneYearFromNow = new Date(
          now.getFullYear() + 1,
          now.getMonth(),
          now.getDate(),
        );

        const payload = {
          title: values.title.trim(),
          slug: values.slug.trim() || slugify(values.title),
          shortDescription: values.shortDescription?.trim() || undefined,
          description: values.description?.trim() || undefined,
          categoryId: values.categoryId?.trim() || undefined,
          language: values.language.trim() || "English",
          targetExam: values.level?.trim() || undefined,
          thumbnail: values.thumbnail?.trim() || undefined,
          deliveryMode: "RECORDED" as const,
          status: "DRAFT" as const,
          price: batch?.price ?? 0,
          currency: batch?.currency ?? "INR",
          startDate: batch?.startDate ?? now.toISOString(),
          endDate: batch?.endDate ?? oneYearFromNow.toISOString(),
        };

        if (isEditing && batch) {
          const updated = await updateBatch.mutateAsync({
            batchId: batch.batchId,
            dto: payload,
          });
          onCreated(updated);
        } else {
          const created = await createBatch.mutateAsync(payload);
          onCreated(created);
        }
        onNext();
      } catch (err: unknown) {
        const apiError = getApiError(err);
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          form.setError(field as FieldPath<Values>, {
            type: "server",
            message,
          });
        }
        if (Object.keys(apiError.fieldErrors).length === 0) {
          toast.error(apiError.message);
        }
      }
    },
    [batch, createBatch, form, isEditing, onCreated, onNext, updateBatch],
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <div className="space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Basic info
          </p>

          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium">
                  Course title <span className="text-destructive">*</span>
                </FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-9"
                    placeholder="e.g. Complete Python Bootcamp"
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
                <FormLabel className="text-xs font-medium">URL slug</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-9 font-mono text-sm"
                    placeholder="complete-python-bootcamp"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="shortDescription"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel className="text-xs font-medium">
                    Short description
                  </FormLabel>
                  {shortDescValue.length > 100 && (
                    <span
                      className={
                        shortDescValue.length >= 200
                          ? "text-[10px] text-destructive"
                          : "text-[10px] text-muted-foreground"
                      }
                    >
                      {shortDescValue.length}/200
                    </span>
                  )}
                </div>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={2}
                    className="resize-none text-sm"
                    placeholder="One sentence that sells the course"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium">
                  Full description
                </FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={4}
                    className="text-sm"
                    placeholder="What students will learn, prerequisites, target audience…"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="space-y-4">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            Metadata
          </p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">Category</FormLabel>
                  <Select
                    value={field.value ? field.value : NO_SELECTION}
                    onValueChange={(next) =>
                      field.onChange(next === NO_SELECTION ? "" : next)
                    }
                  >
                    <FormControl>
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Select…" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_SELECTION}>None</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.categoryId} value={c.categoryId}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="language"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">Language</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-9" placeholder="English" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="level"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-medium">Level</FormLabel>
                  <Select
                    value={field.value ? field.value : NO_SELECTION}
                    onValueChange={(next) =>
                      field.onChange(next === NO_SELECTION ? "" : next)
                    }
                  >
                    <FormControl>
                      <SelectTrigger className="h-9 text-sm">
                        <SelectValue placeholder="Select…" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={NO_SELECTION}>Any level</SelectItem>
                      {COURSE_LEVELS.map((l) => (
                        <SelectItem key={l.value} value={l.value}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="thumbnail"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs font-medium">Thumbnail</FormLabel>
                <ThumbnailUpload
                  preview={thumbnailPreview}
                  storageKey={field.value}
                  folder="courses"
                  onUploadComplete={(key, url) => {
                    field.onChange(key);
                    setThumbnailPreview(url);
                  }}
                  onRemove={() => {
                    field.onChange("");
                    setThumbnailPreview(null);
                  }}
                />
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border/60 pt-4">
          <p className="text-[11px] text-muted-foreground">
            Step 1 of 5 · Details
          </p>
          <Button type="submit" disabled={isPending}>
            {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            {isEditing ? "Save & continue" : "Create course & continue"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
