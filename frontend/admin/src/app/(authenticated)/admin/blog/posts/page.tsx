"use client";

import * as React from "react";
import { toast } from "sonner";
import { useQuery } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, MoreHorizontal, Newspaper, ExternalLink } from "lucide-react";

import { PageLayout } from "@/components/layout/page-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { apiClient } from "@/lib/api/client";
import {
  useCreateResource,
  useDeleteResource,
  useResourceList,
  useUpdateResource,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import { getApiError } from "@/lib/api/errors";
import type { RichNode } from "@/lib/rich-document";
import { BlogPostSheet, slugify } from "./_components/blog-post-sheet";
import { EMPTY_DRAFT, type BlogCategoryOption, type BlogPostDraft } from "./_components/types";

interface PostRow extends ResourceRow {
  id: string;
  title: string;
  slug: string;
  categoryName?: string | null;
  authorName?: string | null;
  status: string;
  views?: number;
  publishedAt?: string | null;
}

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-600 hover:bg-emerald-600",
  SCHEDULED: "bg-amber-500 hover:bg-amber-500",
  ARCHIVED: "bg-muted text-muted-foreground hover:bg-muted",
};

export default function BlogPostsPage() {
  const [draft, setDraft] = React.useState<BlogPostDraft | null>(null);
  const [pendingDelete, setPendingDelete] = React.useState<PostRow | null>(null);
  const [loadingPost, setLoadingPost] = React.useState(false);

  const { data, isLoading, isError, error, refetch } = useResourceList<PostRow>(
    "blog/posts",
    { limit: 50 },
  );
  const create = useCreateResource("blog/posts");
  const update = useUpdateResource("blog/posts");
  const remove = useDeleteResource("blog/posts");

  const categories = useQuery({
    queryKey: ["blog", "categories", "all"],
    queryFn: () =>
      apiClient
        .get<{ data: BlogCategoryOption[] }>("/blog/categories", { params: { limit: 100 } })
        .then((r) => r.data.data ?? []),
  });

  const posts = data?.data ?? [];
  const saving = create.isLoading || update.isLoading || loadingPost;

  const columns: DataTableColumn<PostRow>[] = [
    { key: "title", header: "Title", className: "font-medium", cell: (p) => p.title },
    { key: "categoryName", header: "Category", cell: (p) => p.categoryName || "—" },
    { key: "authorName", header: "Author", cell: (p) => p.authorName || "—" },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <Badge className={STATUS_STYLES[p.status] ?? ""} variant={p.status === "DRAFT" ? "outline" : "default"}>
          {p.status.charAt(0) + p.status.slice(1).toLowerCase()}
        </Badge>
      ),
    },
    { key: "views", header: "Views", cell: (p) => p.views ?? 0 },
  ];

  async function openExisting(row: PostRow) {
    setLoadingPost(true);
    try {
      const post = await apiClient
        .get<{
          id: string;
          title: string;
          slug: string;
          excerpt: string | null;
          contentRich: RichNode[] | null;
          content: string;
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
        }>(`/blog/posts/${row.id}`)
        .then((r) => r.data);

      setDraft({
        id: post.id,
        title: post.title,
        slug: post.slug,
        slugTouched: true,
        excerpt: post.excerpt ?? "",
        contentRich: post.contentRich,
        coverImageUrl: post.coverImageUrl ?? "",
        authorName: post.authorName ?? "",
        status: post.status,
        scheduledAt: post.scheduledAt ?? "",
        categoryIds: post.categoryIds ?? [],
        tagsText: (post.tags ?? []).join(", "),
        metaTitle: post.metaTitle ?? "",
        metaDescription: post.metaDescription ?? "",
        canonicalUrl: post.canonicalUrl ?? "",
        ogImageUrl: post.ogImageUrl ?? "",
      });
    } catch (err) {
      toast.error(getApiError(err, "Could not open that post").message);
    } finally {
      setLoadingPost(false);
    }
  }

  function submit() {
    if (!draft) return;

    const body = {
      title: draft.title.trim(),
      slug: draft.slug.trim() || slugify(draft.title),
      excerpt: draft.excerpt.trim() || undefined,
      contentRich: draft.contentRich ?? undefined,
      coverImageUrl: draft.coverImageUrl.trim() || undefined,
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
      ogImageUrl: draft.ogImageUrl.trim() || undefined,
    };

    const handlers = {
      onSuccess: () => {
        toast.success(draft.id ? "Post updated" : "Post created");
        setDraft(null);
      },
      onError: (err: unknown) =>
        toast.error(getApiError(err, "Could not save the post").message),
    };

    if (draft.id) update.mutate({ ...body, id: draft.id }, handlers);
    else create.mutate(body, handlers);
  }

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Blog posts"
      description="Write and publish articles for the public site."
      actions={
        <Button
          size="sm"
          className="h-9 gap-1.5"
          onClick={() => setDraft({ ...EMPTY_DRAFT })}
        >
          <Plus className="size-3.5" /> New post
        </Button>
      }
    >
      <DataTable
        data={posts}
        columns={columns}
        rowKey={(p) => p.id}
        isLoading={isLoading}
        isError={isError}
        error={error}
        onRetry={() => void refetch()}
        fillHeight
        empty={{
          title: "No posts yet",
          description: "Write your first article for the public blog.",
          icon: <Newspaper className="h-12 w-12" />,
        }}
        rowActions={(p) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9"
                aria-label={`Actions for ${p.title}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => void openExisting(p)}>
                <Pencil className="mr-2 size-3.5" /> Edit
              </DropdownMenuItem>
              {p.status === "PUBLISHED" && (
                <DropdownMenuItem asChild>
                  <a href={`/blog/${p.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="mr-2 size-3.5" /> View on site
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => setPendingDelete(p)}
              >
                <Trash2 className="mr-2 size-3.5" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      />

      <BlogPostSheet
        open={!!draft}
        onOpenChange={(open) => !open && setDraft(null)}
        draft={draft}
        setDraft={setDraft}
        categories={categories.data ?? []}
        onSubmit={submit}
        saving={saving}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title="Delete this post?"
        description={`"${pendingDelete?.title ?? ""}" will be removed from the public blog.`}
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => {
          if (!pendingDelete) return;
          remove.mutate(pendingDelete.id, {
            onSuccess: () => {
              toast.success("Post deleted");
              setPendingDelete(null);
            },
          });
        }}
      />
    </PageLayout>
  );
}
