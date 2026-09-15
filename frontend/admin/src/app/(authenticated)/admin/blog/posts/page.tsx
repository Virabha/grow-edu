"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  MoreHorizontal,
  Newspaper,
  ExternalLink,
} from "lucide-react";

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
import {
  useDeleteResource,
  useResourceList,
  type ResourceRow,
} from "@/lib/hooks/use-resource";
import { env } from "@/lib/env";

interface PostRow extends ResourceRow {
  id: string;
  title: string;
  slug: string;
  categoryName?: string | null;
  authorName?: string | null;
  status: string;
  views?: number;
}

const STATUS_STYLES: Record<string, string> = {
  PUBLISHED: "bg-emerald-600 hover:bg-emerald-600",
  SCHEDULED: "bg-amber-500 hover:bg-amber-500",
  ARCHIVED: "bg-muted text-muted-foreground hover:bg-muted",
};

export default function BlogPostsPage() {
  const router = useRouter();
  const [pendingDelete, setPendingDelete] = React.useState<PostRow | null>(null);

  const { data, isLoading, isError, error, refetch } = useResourceList<PostRow>(
    "blog/posts",
    { limit: 50 },
  );
  const remove = useDeleteResource("blog/posts");

  const posts = data?.data ?? [];

  const columns: DataTableColumn<PostRow>[] = [
    { key: "title", header: "Title", className: "font-medium", cell: (p) => p.title },
    { key: "categoryName", header: "Category", cell: (p) => p.categoryName || "—" },
    { key: "authorName", header: "Author", cell: (p) => p.authorName || "—" },
    {
      key: "status",
      header: "Status",
      cell: (p) => (
        <Badge
          className={STATUS_STYLES[p.status] ?? ""}
          variant={p.status === "DRAFT" ? "outline" : "default"}
        >
          {p.status.charAt(0) + p.status.slice(1).toLowerCase()}
        </Badge>
      ),
    },
    { key: "views", header: "Views", cell: (p) => p.views ?? 0 },
  ];

  return (
    <PageLayout
      scrollable={false}
      className="flex min-h-0 flex-1 flex-col"
      header="Blog posts"
      description="Write and publish articles for the public site."
      actions={
        <Button onClick={() => router.push("/admin/blog/posts/new")}>
          <Plus className="mr-2 h-4 w-4" /> New post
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
        onRowClick={(p) => router.push(`/admin/blog/posts/${p.id}`)}
        empty={{
          title: "No posts yet",
          description: "Write your first article for the public blog.",
          icon: <Newspaper className="h-12 w-12" />,
        }}
        rowActions={(p) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => router.push(`/admin/blog/posts/${p.id}`)}
              >
                <Pencil className="mr-2 h-4 w-4" /> Edit
              </DropdownMenuItem>
              {p.status === "PUBLISHED" && (
                <DropdownMenuItem asChild>
                  <a
                    href={`${env.NEXT_PUBLIC_LEARNER_URL.replace(/\/$/, "")}/blog/${p.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="mr-2 h-4 w-4" /> View on site
                  </a>
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => setPendingDelete(p)}
              >
                <Trash2 className="mr-2 h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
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
