"use client";

import { useEffect } from "react";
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
import { IconPicker } from "./icon-picker";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useCreateWhyChooseUs, useUpdateWhyChooseUs } from "../hooks/use-cms";
import type { WhyChooseUs } from "../types";
import { getApiError } from "@/lib/api/errors";

const schema = z.object({
  iconName: z.string().min(1, "Pick an icon"),
  iconColor: z.string().optional(),
  iconBg: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  displayOrder: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

type Values = z.infer<typeof schema>;

const defaults: Values = {
  iconName: "Award",
  iconColor: "",
  iconBg: "",
  title: "",
  description: "",
  displayOrder: 0,
  isActive: true,
};

function itemToValues(item: WhyChooseUs): Values {
  return {
    iconName: item.iconName || "Award",
    iconColor: item.iconColor ?? "",
    iconBg: item.iconBg ?? "",
    title: item.title,
    description: item.description ?? "",
    displayOrder: item.displayOrder ?? 0,
    isActive: item.isActive,
  };
}

export function WhyChooseFormDialog({
  open,
  onOpenChange,
  item,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item?: WhyChooseUs | null;
}) {
  const isEditing = !!item;
  const create = useCreateWhyChooseUs();
  const update = useUpdateWhyChooseUs();
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    form.reset(item ? itemToValues(item) : defaults);
  }, [item, form]);

  useEffect(() => {
    if (!open) form.reset(defaults);
  }, [open, form]);

  const isPending = create.isLoading || update.isLoading;

  const onSubmit = async (values: Values) => {
    try {
      const payload = {
        iconName: values.iconName,
        iconColor: values.iconColor?.trim() || undefined,
        iconBg: values.iconBg?.trim() || undefined,
        title: values.title.trim(),
        description: values.description?.trim() || undefined,
        displayOrder: values.displayOrder,
        isActive: values.isActive,
      };
      if (isEditing && item) {
        await update.mutateAsync({ id: item.id, dto: payload });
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
      title={isEditing ? "Edit trust point" : "New trust point"}
      description={
        isEditing
          ? "Update this Why Choose Us item."
          : "Add a trust point for the landing page."
      }
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isEditing ? "Save changes" : "Create item"}
      submitting={isPending}
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="iconName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Icon</FormLabel>
                <FormControl>
                  <IconPicker value={field.value} onChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} className="h-9" placeholder="Title" />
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
            name="iconColor"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Icon color (optional)</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      className="size-9 cursor-pointer p-1"
                      value={field.value || "#3b82f6"}
                      onChange={field.onChange}
                    />
                    <Input
                      {...field}
                      placeholder="#3b82f6"
                      className="h-9 flex-1"
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="iconBg"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Icon background (optional)</FormLabel>
                <FormControl>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      className="size-9 cursor-pointer p-1"
                      value={field.value || "#3b82f6"}
                      onChange={field.onChange}
                    />
                    <Input
                      {...field}
                      placeholder="#3b82f615"
                      className="h-9 flex-1"
                    />
                  </div>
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
