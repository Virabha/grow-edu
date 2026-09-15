"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { Save, ExternalLink } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { BackButton } from "@/components/ui/back-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DateTimePicker, parseDateTimeLocal } from "@/components/ui/date-picker";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AsyncMultiSelect,
  type AsyncMultiSelectOption,
} from "@/components/ui/async-multi-select";
import { FileUpload, type FileUploadHandle } from "@/components/ui/file-upload";
import { RichEditor } from "@/features/courses/components/rich-editor/rich-editor";
import { apiClient } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import { getApiError } from "@/lib/api/errors";
import { useCreateResource, useUpdateResource } from "@/lib/hooks/use-resource";
import {
  EMPTY_RICH_DOCUMENT,
  normalizeRichDocument,
  type RichNode,
} from "@/lib/rich-document";
import { EMPTY_DRAFT, type BlogCategoryOption, type BlogPostDraft } from "./types";

const SIDEBAR_DEFAULT_OPEN = ["status", "author", "categories"] as const;

const STATUSES = [
  { value: "DRAFT", label: "Draft" },
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

interface ApiPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  contentRich: RichNode[] | null;
  coverImageUrl: string | null;
  authorName: string | null;
  status: string;
  scheduledAt: string | null;
  categoryIds: string[];
  tags: string[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  ogImageUrl: string | null;
}

export function BlogPostEditor({ postId }: { postId?: string }) {
  const router = useRouter();
  const isEditing = !!postId;
  const [draft, setDraft] = React.useState<BlogPostDraft | null>(
    isEditing ? null : { ...EMPTY_DRAFT },
  );
  const coverUploadRef = React.useRef<FileUploadHandle>(null);
  const ogUploadRef = React.useRef<FileUploadHandle>(null);

  const create = useCreateResource("blog/posts");
  const update = useUpdateResource("blog/posts");

  const categories = useQuery({
    queryKey: ["blog", "categories", "all"],
    queryFn: () =>
      apiClient
        .get<{ data: BlogCategoryOption[] }>("/blog/categories", {
          params: { limit: 100 },
        })
        .then((r) => r.data.data ?? []),
  });

  const post = useQuery({
    queryKey: ["blog", "posts", "detail", postId],
    enabled: isEditing,
    queryFn: () =>
      apiClient.get<ApiPost>(`/blog/posts/${postId}`).then((r) => r.data),
  });

  React.useEffect(() => {
    if (!post.data) return;
    const p = post.data;
    setDraft({
      id: p.id,
      title: p.title,
      slug: p.slug,
      slugTouched: true,
      excerpt: p.excerpt ?? "",
      contentRich: normalizeRichDocument(p.contentRich),
      coverImageUrl: p.coverImageUrl ?? "",
      authorName: p.authorName ?? "",
      status: p.status,
      scheduledAt: p.scheduledAt ?? "",
      categoryIds: p.categoryIds ?? [],
      tagsText: (p.tags ?? []).join(", "),
      metaTitle: p.metaTitle ?? "",
      metaDescription: p.metaDescription ?? "",
      canonicalUrl: p.canonicalUrl ?? "",
      ogImageUrl: p.ogImageUrl ?? "",
    });
  }, [post.data]);

  const loadCategories = React.useCallback(
    async (query: string): Promise<AsyncMultiSelectOption[]> => {
      const term = query.trim().toLowerCase();
      return (categories.data ?? [])
        .filter((c) => !term || c.name.toLowerCase().includes(term))
        .map((c) => ({ value: c.id, label: c.name, secondary: c.slug }));
    },
    [categories.data],
  );

  const saving = create.isLoading || update.isLoading;

  if (post.isError) {
    return (
      <PageLayout header="Blog post" description="">
        <Card>
          <CardContent className="pt-5">
            <p className="text-sm text-destructive">
              {getApiError(post.error, "Could not load this post").message}
            </p>
            <Button
              variant="outline"
              className="mt-3"
              onClick={() => router.push("/admin/blog/posts")}
            >
              Back to posts
            </Button>
          </CardContent>
        </Card>
      </PageLayout>
    );
  }

  if (!draft) {
    return (
      <PageLayout header="Blog post" description="Loading…">
        <div className="space-y-3">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-64 w-full" />
        </div>
      </PageLayout>
    );
  }

  async function save() {
    if (!draft) return;
    if (!draft.title.trim()) {
      toast.error("A post needs a title.");
      return;
    }

    let coverUploaded: { key: string; url: string } | null = null;
    try {
      coverUploaded = (await coverUploadRef.current?.flushUpload()) ?? null;
    } catch {
      return;
    }

    let ogUploaded: { key: string; url: string } | null = null;
    try {
      ogUploaded = (await ogUploadRef.current?.flushUpload()) ?? null;
    } catch {
      return;
    }

    const coverImageUrl = (coverUploaded?.url ?? draft.coverImageUrl).trim() || undefined;
    const ogImageUrl = (ogUploaded?.url ?? draft.ogImageUrl).trim() || undefined;

    const body = {
      title: draft.title.trim(),
      slug: draft.slug.trim() || slugify(draft.title),
      excerpt: draft.excerpt.trim() || undefined,
      contentRich: normalizeRichDocument(draft.contentRich),
      coverImageUrl,
      authorName: draft.authorName.trim() || undefined,
      status: draft.status,
      scheduledAt:
        draft.status === "SCHEDULED" && draft.scheduledAt
          ? new Date(draft.scheduledAt).toISOString()
          : undefined,
      categoryIds: draft.categoryIds,
      tags: draft.tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      metaTitle: draft.metaTitle.trim() || undefined,
      metaDescription: draft.metaDescription.trim() || undefined,
      canonicalUrl: draft.canonicalUrl.trim() || undefined,
      ogImageUrl,
    };

    const handlers = {
      onSuccess: () => {
        toast.success(isEditing ? "Post saved" : "Post created");
        router.push("/admin/blog/posts");
      },
      onError: (err: unknown) =>
        toast.error(getApiError(err, "Could not save the post").message),
    };

    if (isEditing && draft.id) update.mutate({ ...body, id: draft.id }, handlers);
    else create.mutate(body, handlers);
  }

  const selectedCategories: AsyncMultiSelectOption[] = draft.categoryIds
    .map((id) => (categories.data ?? []).find((c) => c.id === id))
    .filter((c): c is BlogCategoryOption => !!c)
    .map((c) => ({ value: c.id, label: c.name, secondary: c.slug }));

  return (
    <PageLayout
      header={isEditing ? "Edit post" : "New post"}
      description="Write for the public blog. Images, video and file attachments are supported."
      actions={
        <div className="flex items-center gap-2">
          <BackButton href="/admin/blog/posts" label="All posts" />
          {isEditing && draft.status === "PUBLISHED" && (
            <Button variant="outline" asChild>
              <a
                href={`/blog/${draft.slug}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink className="mr-2 h-4 w-4" /> View
              </a>
            </Button>
          )}
          <Button onClick={save} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? "Saving…" : isEditing ? "Save changes" : "Create post"}
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardContent className="space-y-4 pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="post-title">Title</Label>
                <Input
                  id="post-title"
                  value={draft.title}
                  placeholder="How to revise for JEE Advanced"
                  className="h-11 text-base"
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
                  /blog/{draft.slug || "your-post"}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="post-excerpt">Excerpt</Label>
                <Textarea
                  id="post-excerpt"
                  rows={2}
                  value={draft.excerpt}
                  placeholder="One or two sentences shown on the blog index."
                  onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-2 pt-5">
              <Label>Body</Label>
              <RichEditor
                value={draft.contentRich ?? EMPTY_RICH_DOCUMENT}
                onChange={(value) =>
                  setDraft({
                    ...draft,
                    contentRich: normalizeRichDocument(value),
                  })
                }
                uploadImage={(file) => uploadFile(file, "misc")}
                placeholder="Write the article…"
                maxHeightClassName="max-h-[62vh]"
              />
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit self-start">
          <CardContent className="px-4 pb-2 pt-1">
            <Accordion
              type="multiple"
              defaultValue={[...SIDEBAR_DEFAULT_OPEN]}
              className="w-full"
            >
              <AccordionItem value="status" className="border-border">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  Status
                </AccordionTrigger>
                <AccordionContent className="space-y-3">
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

                  {draft.status === "SCHEDULED" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="post-scheduled">Publish at</Label>
                      <DateTimePicker
                        id="post-scheduled"
                        value={parseDateTimeLocal(draft.scheduledAt)}
                        onChange={(date) =>
                          setDraft({
                            ...draft,
                            scheduledAt: date ? date.toISOString() : "",
                          })
                        }
                        placeholder="Publish at"
                      />
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="author" className="border-border">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  Author
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1.5">
                    <Label htmlFor="post-author">Author</Label>
                    <Input
                      id="post-author"
                      className="h-9"
                      value={draft.authorName}
                      placeholder="Aditya"
                      onChange={(e) =>
                        setDraft({ ...draft, authorName: e.target.value })
                      }
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="categories" className="border-border">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  Categories
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1.5">
                    <Label>Categories</Label>
                    <AsyncMultiSelect
                      value={selectedCategories}
                      onChange={(next) =>
                        setDraft({
                          ...draft,
                          categoryIds: next.map((o) => o.value),
                        })
                      }
                      loadOptions={loadCategories}
                      placeholder="Attach categories…"
                      searchPlaceholder="Search categories…"
                      emptyMessage="No categories yet — create one first."
                    />
                    <p className="text-xs text-muted-foreground">
                      The first is the primary category, used for breadcrumbs and
                      the canonical URL.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="tags" className="border-border">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  Tags
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1.5">
                    <Label htmlFor="post-tags">Tags</Label>
                    <Input
                      id="post-tags"
                      className="h-9"
                      value={draft.tagsText}
                      placeholder="revision, strategy, jee"
                      onChange={(e) =>
                        setDraft({ ...draft, tagsText: e.target.value })
                      }
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="cover" className="border-border">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  Cover image
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1.5">
                    <Label>Cover image</Label>
                    <FileUpload
                      ref={coverUploadRef}
                      preview={draft.coverImageUrl || null}
                      value={null}
                      deferUpload
                      cropAspect={16 / 9}
                      aspectClassName="aspect-video"
                      folder="blog"
                      label="Upload cover"
                      onUploadComplete={(_key, url) =>
                        setDraft((d) => (d ? { ...d, coverImageUrl: url } : d))
                      }
                      onRemove={() =>
                        setDraft((d) => (d ? { ...d, coverImageUrl: "" } : d))
                      }
                      className="w-full"
                    />
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="seo" className="border-border last:border-b-0">
                <AccordionTrigger className="py-3 text-sm hover:no-underline">
                  SEO
                </AccordionTrigger>
                <AccordionContent className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="post-meta-title">Meta title</Label>
                    <Input
                      id="post-meta-title"
                      className="h-9"
                      value={draft.metaTitle}
                      placeholder="Defaults to the post title"
                      onChange={(e) =>
                        setDraft({ ...draft, metaTitle: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="post-meta-description">Meta description</Label>
                    <Textarea
                      id="post-meta-description"
                      rows={3}
                      value={draft.metaDescription}
                      placeholder="Defaults to the excerpt."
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
                      placeholder="https://…"
                      className="h-9 font-mono text-xs"
                      onChange={(e) =>
                        setDraft({ ...draft, canonicalUrl: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Social share image</Label>
                    <FileUpload
                      ref={ogUploadRef}
                      preview={draft.ogImageUrl || null}
                      value={null}
                      deferUpload
                      cropAspect={1200 / 630}
                      aspectClassName="aspect-[1200/630]"
                      folder="blog"
                      label="Upload social image"
                      onUploadComplete={(_key, url) =>
                        setDraft((d) => (d ? { ...d, ogImageUrl: url } : d))
                      }
                      onRemove={() =>
                        setDraft((d) => (d ? { ...d, ogImageUrl: "" } : d))
                      }
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">
                      Defaults to the cover image when left empty.
                    </p>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  );
}
