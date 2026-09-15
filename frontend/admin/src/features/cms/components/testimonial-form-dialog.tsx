"use client";

import { useEffect, useRef } from "react";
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
import { FormSheet } from "@/components/ui/form-sheet";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useCreateTestimonial, useUpdateTestimonial } from "../hooks/use-cms";
import type { Testimonial } from "../types";
import { getApiError } from "@/lib/api/errors";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  role: z.string().optional(),
  company: z.string().optional(),
  rating: z.coerce.number().min(1).max(5).default(5),
  text: z.string().min(1, "Testimonial text is required"),
  course: z.string().optional(),
  avatarUrl: z.string().optional(),
  displayOrder: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  name: "",
  role: "",
  company: "",
  rating: 5,
  text: "",
  course: "",
  avatarUrl: "",
  displayOrder: 0,
  isActive: true,
};

function testimonialToValues(t: Testimonial): Values {
  return {
    name: t.name,
    role: t.role ?? "",
    company: t.company ?? "",
    rating: t.rating ?? 5,
    text: t.text,
    course: t.course ?? "",
    avatarUrl: t.avatarUrl ?? "",
    displayOrder: t.displayOrder ?? 0,
    isActive: t.isActive,
  };
}

export function TestimonialFormDialog(props: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  testimonial?: Testimonial | null;
}) {
  const { open, onOpenChange, testimonial } = props;
  const isEditing = !!testimonial;
  const create = useCreateTestimonial();
  const update = useUpdateTestimonial();
  const avatarUploadRef = useRef<FileUploadHandle>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    form.reset(testimonial ? testimonialToValues(testimonial) : defaults);
  }, [testimonial, form]);

  useEffect(() => {
    if (!open) form.reset(defaults);
  }, [open, form]);

  const isPending = create.isLoading || update.isLoading;

  const onSubmit = async (values: Values) => {
    try {
      let avatarUploaded: { key: string; url: string } | null = null;
      try {
        avatarUploaded = (await avatarUploadRef.current?.flushUpload()) ?? null;
      } catch {
        return;
      }
      const avatarUrl = avatarUploaded?.url ?? values.avatarUrl;
      const payload = {
        name: values.name.trim(),
        role: values.role?.trim() || undefined,
        company: values.company?.trim() || undefined,
        rating: values.rating,
        text: values.text.trim(),
        course: values.course?.trim() || undefined,
        avatarUrl: avatarUrl?.trim() || undefined,
        displayOrder: values.displayOrder,
        isActive: values.isActive,
      };
      if (isEditing && testimonial) {
        await update.mutateAsync({
          id: testimonial.testimonialId,
          dto: payload,
        });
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
  };

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit testimonial" : "New testimonial"}
      description={
        isEditing
          ? "Update this learner quote."
          : "Add a testimonial for the landing page."
      }
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isEditing ? "Save changes" : "Create testimonial"}
      submitting={isPending}
    >
      <Form {...form}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="h-9"
                      placeholder="Student name"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating (1–5)</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      max={5}
                      className="h-9"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="role"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Role (optional)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="h-9"
                      placeholder="e.g. Software Engineer"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="company"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company (optional)</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      className="h-9"
                      placeholder="e.g. Google"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="text"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Testimonial text</FormLabel>
                <FormControl>
                  <Textarea
                    {...field}
                    rows={4}
                    placeholder="What the student said…"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="course"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Course (optional)</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    className="h-9"
                    placeholder="Course name"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="avatarUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Avatar (optional)</FormLabel>
                <FormControl>
                  <FileUpload
                    ref={avatarUploadRef}
                    preview={field.value || null}
                    value={null}
                    deferUpload
                    cropAspect={1}
                    aspectClassName="aspect-square"
                    folder="testimonials"
                    label="Upload avatar"
                    onUploadComplete={(_key, url) => field.onChange(url)}
                    onRemove={() => field.onChange("")}
                    className="w-full"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
