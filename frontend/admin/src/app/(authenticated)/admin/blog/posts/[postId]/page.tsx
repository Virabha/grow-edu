"use client";

import { use } from "react";
import { BlogPostEditor } from "@/features/blog/components/blog-post-editor";

export default function EditBlogPostPage({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = use(params);
  return <BlogPostEditor postId={postId} />;
}
