"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { Switch } from "@/components/ui/switch";
import { FileUpload } from "@/components/ui/file-upload";
import { SecureImage } from "@/components/ui/secure-image";
import { FormSheet } from "@/components/ui/form-sheet";
import { IconPicker } from "./icon-picker";
import { FormBuilder } from "./form-builder";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useCreateService, useUpdateService } from "../hooks/use-cms";
import { X } from "lucide-react";
import type { Service, FormSchema } from "../types";
import { getApiError } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  description: z.string().optional(),
  imageUrl: z.string().optional(),
  screenshots: z.array(z.string()).default([]),
  iconName: z.string().optional(),
  displayOrder: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  title: "",
  slug: "",
  description: "",
  imageUrl: "",
  screenshots: [],
  iconName: "BookOpen",
  displayOrder: 0,
  isActive: true,
};

function slugify(s: string) {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

function serviceToValues(s: Service): Values {
  return {
    title: s.title,
    slug: s.slug,
    description: s.description ?? "",
    imageUrl: s.imageUrl ?? "",
    screenshots: s.screenshots ?? [],
    iconName: s.iconName ?? "BookOpen",
    displayOrder: s.displayOrder ?? 0,
    isActive: s.isActive,
  };
}

export function ServiceFormDialog(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  service?: Service | null;
}) {
  const { open, onOpenChange, service } = props;
  const isEditing = !!service;
  const create = useCreateService();
  const update = useUpdateService();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [screenshotPreviews, setScreenshotPreviews] = useState<string[]>([]);
  // Keep formSchema in local state — react-hook-form can't track deep nested objects reliably
  const [formSchema, setFormSchema] = useState<FormSchema | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    if (service) {
      form.reset(serviceToValues(service));
      setImagePreview(service.imageUrl || null);
      setScreenshotPreviews(service.screenshots ?? []);
      setFormSchema(service.formSchema ?? null);
    } else {
      form.reset(defaults);
      setImagePreview(null);
      setScreenshotPreviews([]);
      setFormSchema(null);
    }
  }, [service, form]);

  useEffect(() => {
    if (!open) {
      form.reset(defaults);
      setImagePreview(null);
      setScreenshotPreviews([]);
      setFormSchema(null);
    }
  }, [open, form]);

  function handleRemoveScreenshot(index: number) {
    const currentScreenshots = form.getValues("screenshots");
    const updated = currentScreenshots.filter((_, i) => i !== index);
    form.setValue("screenshots", updated);
    setScreenshotPreviews((prev) => prev.filter((_, i) => i !== index));
  }

  const isPending = create.isLoading || update.isLoading;

  async function handleSubmitForm(values: Values) {
    try {
      const slug = values.slug.trim() || slugify(values.title);
      const payload = {
        title: values.title.trim(),
        slug,
        description: values.description?.trim() || undefined,
        imageUrl: values.imageUrl?.trim() || undefined,
        screenshots: values.screenshots.length > 0 ? values.screenshots : undefined,
        iconName: values.iconName?.trim() || undefined,
        formSchema: formSchema || null,
        displayOrder: values.displayOrder,
        isActive: values.isActive,
      };
      if (isEditing && service) {
        await update.mutateAsync({ id: service.serviceId, dto: payload });
      } else {
        await create.mutateAsync(payload);
      }
      onOpenChange(false);
    } catch (err) {
      const apiError = getApiError(err);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    }
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit service" : "New service"}
      description={
        isEditing
          ? "Update this service offering."
          : "Add a service shown on the learner site."
      }
      onSubmit={form.handleSubmit(handleSubmitForm)}
      submitLabel={isEditing ? "Save changes" : "Create service"}
      submitting={isPending}
      size="lg"
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} className="h-9" placeholder="Service title" />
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
                <FormLabel>Slug</FormLabel>
                <FormControl>
                  <Input {...field} className="h-9" placeholder="service-slug" />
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
                <FormLabel>Description (optional)</FormLabel>
                <FormControl>
                  <Textarea {...field} rows={3} placeholder="Description" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="imageUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Cover image (optional)</FormLabel>
                <div className="space-y-2">
                  {(imagePreview || field.value) && (
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
                      {imagePreview?.startsWith("http") ||
                      imagePreview?.startsWith("blob:") ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <SecureImage
                          src={field.value || imagePreview || ""}
                          alt="Preview"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  )}
                  <FileUpload
                    onUploadComplete={(key, url) => {
                      field.onChange(key);
                      setImagePreview(url);
                    }}
                    folder="services"
                    label="Upload Cover Image"
                    className="w-full"
                  />
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="screenshots"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Screenshots</FormLabel>
                <div className="space-y-2">
                  {screenshotPreviews.length > 0 && (
                    <div className="grid grid-cols-2 gap-2">
                      {screenshotPreviews.map((preview, idx) => (
                        <div
                          key={idx}
                          className="group relative aspect-video overflow-hidden rounded-lg border border-border bg-muted"
                        >
                          {preview.startsWith("http") ||
                          preview.startsWith("blob:") ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={preview}
                              alt={`Screenshot ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <SecureImage
                              src={field.value[idx] || preview}
                              alt={`Screenshot ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                          )}
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute right-1 top-1 size-7 opacity-0 transition-opacity group-hover:opacity-100"
                            onClick={() => handleRemoveScreenshot(idx)}
                            aria-label={`Remove screenshot ${idx + 1}`}
                          >
                            <X className="size-3.5" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                  <FileUpload
                    onUploadComplete={(key, url) => {
                      const currentScreenshots = form.getValues("screenshots");
                      form.setValue("screenshots", [
                        ...currentScreenshots,
                        key,
                      ]);
                      setScreenshotPreviews((prev) => [...prev, url]);
                    }}
                    folder="services/screenshots"
                    label="Add Screenshot"
                    className="w-full"
                  />
                </div>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="iconName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Icon (optional)</FormLabel>
                <FormControl>
                  <IconPicker
                    value={field.value || "BookOpen"}
                    onChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
            <p className="text-sm font-medium leading-none">
              Application form builder
            </p>
            <div className="mt-1.5">
              <FormBuilder value={formSchema} onChange={setFormSchema} />
            </div>
          </div>

          <FormField
            control={form.control}
            name="displayOrder"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Display order</FormLabel>
                <FormControl>
                  <Input type="number" min={0} className="h-9" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
                <FormLabel className="!mt-0">Visible</FormLabel>
                <FormControl>
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </Form>
    </FormSheet>
  );
}
