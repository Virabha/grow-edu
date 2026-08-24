"use client";

import * as React from "react";
import { toast } from "sonner";

import { FormSheet } from "@/components/ui/form-sheet";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DateTimePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  AsyncMultiSelect,
  type AsyncMultiSelectOption,
} from "@/components/ui/async-multi-select";
import { ImageUploadField } from "@/components/ui/image-upload-field";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import { uploadFile } from "@/lib/api/upload";
import type { RichNode } from "@/lib/rich-document";
import type { BlogCategoryOption, BlogPostDraft } from "./types";

const STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

const EMPTY_BODY: RichNode[] = [{ type: "p", children: [{ text: "" }] }];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function BlogPostSheet({
  open,
  onOpenChange,
  draft,
  setDraft,
  categories,
  onSubmit,
  saving,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: BlogPostDraft | null;
  setDraft: (next: BlogPostDraft) => void;
  categories: BlogCategoryOption[];
  onSubmit: () => void;
  saving: boolean;
}) {
  const loadCategories = React.useCallback(
    async (query: string): Promise<AsyncMultiSelectOption[]> => {
      const term = query.trim().toLowerCase();
      return categories
        .filter((c) => !term || c.name.toLowerCase().includes(term))
        .map((c) => ({ value: c.id, label: c.name, secondary: c.slug }));
    },
    [categories],
  );

  if (!draft) return null;

  const selectedCategories: AsyncMultiSelectOption[] = draft.categoryIds
    .map((id) => categories.find((c) => c.id === id))
    .filter((c): c is BlogCategoryOption => !!c)
    .map((c) => ({ value: c.id, label: c.name, secondary: c.slug }));

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={draft.id ? "Edit post" : "New post"}
      description="Written content for the public blog."
      submitLabel={draft.id ? "Save changes" : "Create post"}
      submitting={saving}
      size="lg"
      onSubmit={(event) => {
        event.preventDefault();
        if (!draft.title.trim()) {
          toast.error("A post needs a title.");
          return;
        }
        onSubmit();
      }}
    >
      <Tabs defaultValue="content" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="content">Content</TabsTrigger>
          <TabsTrigger value="organise">Organise</TabsTrigger>
          <TabsTrigger value="seo">SEO</TabsTrigger>
        </TabsList>

        <TabsContent value="content" className="mt-3 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="post-title">Title</Label>
            <Input
              id="post-title"
              value={draft.title}
              placeholder="How to revise for JEE Advanced"
              onChange={(e) => {
                const title = e.target.value;
                setDraft({
                  ...draft,
                  title,
                  slug: draft.slugTouched ? draft.slug : slugify(title),
                });
              }}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-slug">Slug</Label>
            <Input
              id="post-slug"
              value={draft.slug}
              placeholder="how-to-revise"
              className="font-mono text-xs"
              onChange={(e) =>
                setDraft({ ...draft, slug: e.target.value, slugTouched: true })
              }
            />
            <p className="text-xs text-muted-foreground">
              Appears at /blog/{draft.slug || "your-post"}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-excerpt">Excerpt</Label>
            <Textarea
              id="post-excerpt"
              rows={3}
              value={draft.excerpt}
              placeholder="One or two sentences shown on the blog index."
              onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Body</Label>
            <RichEditor
              value={draft.contentRich ?? EMPTY_BODY}
              onChange={(value) => setDraft({ ...draft, contentRich: value })}
              uploadImage={(file) => uploadFile(file, "misc")}
              placeholder="Write the article…"
              maxHeightClassName="max-h-[46vh]"
            />
          </div>
        </TabsContent>

        <TabsContent value="organise" className="mt-3 space-y-4">
          <div className="space-y-1.5">
            <Label>Categories</Label>
            <AsyncMultiSelect
              value={selectedCategories}
              onChange={(next) =>
                setDraft({ ...draft, categoryIds: next.map((o) => o.value) })
              }
              loadOptions={loadCategories}
              placeholder="Attach categories…"
              searchPlaceholder="Search categories…"
              emptyMessage="No categories yet — create one first."
            />
            <p className="text-xs text-muted-foreground">
              The first category is the primary one, used for breadcrumbs and the
              canonical URL.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Cover image</Label>
            <ImageUploadField
              value={draft.coverImageUrl}
              onChange={(url) => setDraft({ ...draft, coverImageUrl: url })}
              uploadType="thumbnails"
              previewClassName="h-16 w-24"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="post-author">Author</Label>
              <Input
                id="post-author"
                value={draft.authorName}
                placeholder="Aditya"
                onChange={(e) => setDraft({ ...draft, authorName: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="post-status">Status</Label>
              <Select
                value={draft.status}
                onValueChange={(status) => setDraft({ ...draft, status })}
              >
                <SelectTrigger id="post-status" className="h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {draft.status === "SCHEDULED" && (
            <div className="space-y-1.5">
              <Label htmlFor="post-scheduled">Publish at</Label>
              <DateTimePicker
                id="post-scheduled"
                value={
                  draft.scheduledAt ? new Date(draft.scheduledAt) : undefined
                }
                onChange={(date) =>
                  setDraft({
                    ...draft,
                    scheduledAt: date ? date.toISOString() : "",
                  })
                }
                placeholder="Pick date and time"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="post-tags">Tags</Label>
            <Input
              id="post-tags"
              value={draft.tagsText}
              placeholder="revision, strategy, jee"
              onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">Separate tags with commas.</p>
          </div>
        </TabsContent>

        <TabsContent value="seo" className="mt-3 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="post-meta-title">Meta title</Label>
            <Input
              id="post-meta-title"
              value={draft.metaTitle}
              placeholder="Defaults to the post title"
              onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-meta-description">Meta description</Label>
            <Textarea
              id="post-meta-description"
              rows={3}
              value={draft.metaDescription}
              placeholder="Defaults to the excerpt. Aim for 150–160 characters."
              onChange={(e) =>
                setDraft({ ...draft, metaDescription: e.target.value })
              }
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="post-canonical">Canonical URL</Label>
            <Input
              id="post-canonical"
              value={draft.canonicalUrl}
              placeholder="https://…  (only if this was published elsewhere first)"
              className="font-mono text-xs"
              onChange={(e) => setDraft({ ...draft, canonicalUrl: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Social share image</Label>
            <ImageUploadField
              value={draft.ogImageUrl}
              onChange={(url) => setDraft({ ...draft, ogImageUrl: url })}
              uploadType="thumbnails"
              previewClassName="h-16 w-24"
              placeholder="Defaults to the cover image"
            />
          </div>
        </TabsContent>
      </Tabs>
    </FormSheet>
  );
}
