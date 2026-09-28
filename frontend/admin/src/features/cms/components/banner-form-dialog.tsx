"use client";

import { useEffect, useRef, useState } from "react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { FormSheet } from "@/components/ui/form-sheet";
import { toast } from "sonner";
import type { FieldPath } from "react-hook-form";
import { useCreateBanner, useUpdateBanner } from "../hooks/use-cms";
import type { Banner } from "../types";
import { getApiError } from "@/lib/api/errors";
import { LinkTargetField } from "@/components/admin/link-target-field";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  subtitle: z.string().optional(),
  description: z.string().optional(),
  imageUrl: z.string().min(1, "Image URL is required"),
  overlayColor: z.string().optional(),
  overlayOpacity: z.coerce.number().min(0).max(100).default(40),
  textColor: z.string().optional(),
  textAlign: z.string().optional(),
  ctaText: z.string().optional(),
  ctaLink: z.string().optional(),
  ctaStyle: z.string().optional(),
  secondaryCtaText: z.string().optional(),
  secondaryCtaLink: z.string().optional(),
  badgeText: z.string().optional(),
  badgeColor: z.string().optional(),
  displayOrder: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

type Values = z.infer<typeof schema>;

const PENDING_IMAGE = "__pending__";

const defaults: Values = {
  title: "",
  subtitle: "",
  description: "",
  imageUrl: "",
  overlayColor: "rgba(0,0,0,0.4)",
  overlayOpacity: 40,
  textColor: "#ffffff",
  textAlign: "left",
  ctaText: "",
  ctaLink: "",
  ctaStyle: "primary",
  secondaryCtaText: "",
  secondaryCtaLink: "",
  badgeText: "",
  badgeColor: "",
  displayOrder: 0,
  isActive: true,
};

function bannerToValues(b: Banner): Values {
  return {
    title: b.title,
    subtitle: b.subtitle ?? "",
    description: b.description ?? "",
    imageUrl: b.imageUrl,
    overlayColor: b.overlayColor ?? "rgba(0,0,0,0.4)",
    overlayOpacity: b.overlayOpacity ?? 40,
    textColor: b.textColor ?? "#ffffff",
    textAlign: b.textAlign ?? "left",
    ctaText: b.ctaText ?? "",
    ctaLink: b.ctaLink ?? "",
    ctaStyle: b.ctaStyle ?? "primary",
    secondaryCtaText: b.secondaryCtaText ?? "",
    secondaryCtaLink: b.secondaryCtaLink ?? "",
    badgeText: b.badgeText ?? "",
    badgeColor: b.badgeColor ?? "",
    displayOrder: b.displayOrder,
    isActive: b.isActive,
  };
}

export function BannerFormDialog(props: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  banner?: Banner | null;
}) {
  const { open, onOpenChange, banner } = props;
  const isEditing = !!banner;
  const create = useCreateBanner();
  const update = useUpdateBanner();
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const imageUploadRef = useRef<FileUploadHandle>(null);
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });

  useEffect(() => {
    form.reset(banner ? bannerToValues(banner) : defaults);
    setImagePreview(banner?.imageUrl || null);
  }, [banner, form]);

  useEffect(() => {
    if (!open) { form.reset(defaults); setImagePreview(null); }
  }, [open, form]);

  const onSubmit = async (values: Values) => {
    try {
      setSaving(true);
      let uploaded: { key: string; url: string } | null = null;
      try {
        uploaded = (await imageUploadRef.current?.flushUpload()) ?? null;
      } catch {
        return;
      }
      const imageUrl = (uploaded?.key ?? values.imageUrl).trim();
      if (!imageUrl || imageUrl === PENDING_IMAGE) {
        form.setError("imageUrl", {
          type: "manual",
          message: "Image URL is required",
        });
        return;
      }
      const clean = (v: string | undefined) => v?.trim() || undefined;
      const payload = {
        title: values.title.trim(),
        subtitle: clean(values.subtitle),
        description: clean(values.description),
        imageUrl,
        overlayColor: clean(values.overlayColor),
        overlayOpacity: values.overlayOpacity,
        textColor: clean(values.textColor),
        textAlign: clean(values.textAlign),
        ctaText: clean(values.ctaText),
        ctaLink: clean(values.ctaLink),
        ctaStyle: clean(values.ctaStyle),
        secondaryCtaText: clean(values.secondaryCtaText),
        secondaryCtaLink: clean(values.secondaryCtaLink),
        badgeText: clean(values.badgeText),
        badgeColor: clean(values.badgeColor),
        displayOrder: values.displayOrder,
        isActive: values.isActive,
      };
      if (isEditing && banner)
        await update.mutateAsync({ id: banner.bannerId, dto: payload });
      else await create.mutateAsync(payload);
      onOpenChange(false);
    } catch (err) {
      const apiError = getApiError(err);
      for (const [field, message] of Object.entries(apiError.fieldErrors)) {
        form.setError(field as FieldPath<Values>, { type: "server", message });
      }
      if (Object.keys(apiError.fieldErrors).length === 0) {
        toast.error(apiError.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? "Edit banner" : "New banner"}
      description={
        isEditing
          ? "Update this hero banner."
          : "Add a banner for the learner homepage."
      }
      onSubmit={form.handleSubmit(onSubmit)}
      submitLabel={isEditing ? "Save changes" : "Create banner"}
      submitting={saving || create.isLoading || update.isLoading}
      size="lg"
    >
      <Form {...form}>
        <div className="space-y-4">
          <FormField
            control={form.control}
            name="isActive"
            render={({ field }) => (
              <FormItem className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2.5">
                <div className="space-y-0.5">
                  <FormLabel className="!mt-0">Visible on the public site</FormLabel>
                  <p className="text-xs text-muted-foreground">
                    {field.value
                      ? "Visitors can see this banner."
                      : "Hidden — this banner will not appear on the learner site."}
                  </p>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <Tabs id="admin-banner-form" defaultValue="content" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="style">Style</TabsTrigger>
              <TabsTrigger value="actions">Actions</TabsTrigger>
            </TabsList>

            <TabsContent value="content" className="mt-3 space-y-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title *</FormLabel>
                    <FormControl>
                      <Input className="h-9" placeholder="Banner headline" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="subtitle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Subtitle</FormLabel>
                    <FormControl>
                      <Input className="h-9" placeholder="Secondary text" {...field} />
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
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Banner description"
                        rows={3}
                        {...field}
                      />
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
                    <FormLabel>Banner image *</FormLabel>
                    <FileUpload
                      key={`${open ? "open" : "closed"}-${banner?.bannerId ?? "new"}`}
                      ref={imageUploadRef}
                      preview={imagePreview}
                      value={
                        field.value && field.value !== PENDING_IMAGE
                          ? field.value
                          : null
                      }
                      deferUpload
                      cropAspect={21 / 9}
                      onPendingFile={(file) => {
                        if (file && !field.value) {
                          field.onChange(PENDING_IMAGE);
                        }
                      }}
                      onUploadComplete={(key, url) => {
                        field.onChange(key);
                        setImagePreview(url);
                      }}
                      onRemove={() => {
                        field.onChange("");
                        setImagePreview(null);
                      }}
                      folder="banners"
                      label="Upload Image"
                      aspectClassName="aspect-[21/9]"
                      className="w-full"
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="badgeText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Badge text</FormLabel>
                      <FormControl>
                        <Input className="h-9" placeholder="e.g. New" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="badgeColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Badge color</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            className="size-9 cursor-pointer p-1"
                            value={field.value || "#3b82f6"}
                            onChange={field.onChange}
                          />
                          <Input
                            placeholder="#3b82f6"
                            {...field}
                            className="h-9 flex-1"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </TabsContent>

            <TabsContent value="style" className="mt-3 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="textColor"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Text color</FormLabel>
                      <FormControl>
                        <div className="flex items-center gap-2">
                          <Input
                            type="color"
                            className="size-9 cursor-pointer p-1"
                            value={field.value || "#ffffff"}
                            onChange={field.onChange}
                          />
                          <Input {...field} className="h-9 flex-1" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="textAlign"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Text alignment</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="left">Left</SelectItem>
                          <SelectItem value="center">Center</SelectItem>
                          <SelectItem value="right">Right</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="overlayOpacity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>
                      Overlay opacity: {field.value}%
                    </FormLabel>
                    <FormControl>
                      <Slider
                        min={0}
                        max={100}
                        step={5}
                        value={[field.value]}
                        onValueChange={([v]) => field.onChange(v)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="overlayColor"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Overlay color</FormLabel>
                    <FormControl>
                      <Input
                        className="h-9"
                        placeholder="rgba(0,0,0,0.4)"
                        {...field}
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
            </TabsContent>

            <TabsContent value="actions" className="mt-3 space-y-4">
              <p className="text-sm text-muted-foreground">
                Primary call-to-action
              </p>
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={form.control}
                  name="ctaText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Button text</FormLabel>
                      <FormControl>
                        <Input
                          className="h-9"
                          placeholder="Explore Courses"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="ctaLink"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Button link</FormLabel>
                      <LinkTargetField
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        placeholder="/batches"
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="ctaStyle"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Button style</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={field.onChange}
                    >
                      <FormControl>
                        <SelectTrigger className="h-9">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="primary">Primary</SelectItem>
                        <SelectItem value="secondary">Secondary</SelectItem>
                        <SelectItem value="outline">Outline</SelectItem>
                        <SelectItem value="ghost">Ghost</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-4 border-t border-border pt-4">
                <p className="text-sm text-muted-foreground">
                  Secondary call-to-action (optional)
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <FormField
                    control={form.control}
                    name="secondaryCtaText"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Button text</FormLabel>
                        <FormControl>
                          <Input
                            className="h-9"
                            placeholder="Learn More"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="secondaryCtaLink"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Button link</FormLabel>
                        <LinkTargetField
                          value={field.value ?? ""}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          placeholder="/about-us"
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </Form>
    </FormSheet>
  );
}
