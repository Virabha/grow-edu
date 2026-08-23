"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRichContent } from "@/lib/hooks/use-course-player";
import type { RichBlock } from "@/lib/api/services/course-player";

function RichBlockRenderer({ block }: { block: RichBlock }) {
  const type = block.type;

  if (type === "HEADING") {
    const text = typeof block.text === "string" ? block.text : "";
    const level = typeof block.level === "number" ? block.level : 2;
    if (level === 1)
      return <h1 className="mb-3 font-display text-2xl font-semibold text-foreground sm:text-3xl">{text}</h1>;
    if (level === 2)
      return <h2 className="mb-2.5 font-display text-xl font-semibold text-foreground sm:text-2xl">{text}</h2>;
    return <h3 className="mb-2 font-display text-lg font-semibold text-foreground">{text}</h3>;
  }

  if (type === "PARAGRAPH") {
    const text = typeof block.text === "string" ? block.text : "";
    return <p className="mb-3 leading-relaxed text-foreground/85">{text}</p>;
  }

  if (type === "BULLET_LIST" || type === "NUMBERED_LIST") {
    const items = Array.isArray(block.items) ? block.items : [];
    const Tag = type === "NUMBERED_LIST" ? "ol" : "ul";
    return (
      <Tag
        className={cn(
          "mb-3 space-y-1 pl-5",
          type === "NUMBERED_LIST" ? "list-decimal" : "list-disc",
        )}
      >
        {items.map((item, i) => (
          <li key={i} className="leading-relaxed text-foreground/85">
            {typeof item === "string" ? item : ""}
          </li>
        ))}
      </Tag>
    );
  }

  if (type === "CODE") {
    const code = typeof block.code === "string" ? block.code : "";
    return (
      <pre className="mb-3 overflow-x-auto rounded-xl bg-muted p-3.5 font-mono text-sm text-foreground/90">
        <code>{code}</code>
      </pre>
    );
  }

  if (type === "IMAGE") {
    const url = typeof block.url === "string" ? block.url : "";
    const alt = typeof block.alt === "string" ? block.alt : "";
    if (!url) return null;
    return (
      <figure className="mb-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          className="mx-auto max-w-full rounded-xl border border-border/80"
        />
        {alt && (
          <figcaption className="mt-1.5 text-center text-xs text-muted-foreground">
            {alt}
          </figcaption>
        )}
      </figure>
    );
  }

  if (type === "QUOTE") {
    const text = typeof block.text === "string" ? block.text : "";
    return (
      <blockquote className="mb-3 border-l-2 border-primary pl-3.5 italic text-muted-foreground">
        {text}
      </blockquote>
    );
  }

  if (type === "DIVIDER") {
    return <hr className="mb-3 border-border" />;
  }

  if (type === "TABLE") {
    const headers = Array.isArray(block.headers) ? block.headers : [];
    const rows = Array.isArray(block.rows) ? block.rows : [];
    return (
      <div className="mb-3 overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted">
              {headers.map((h, i) => (
                <th key={i} className="px-3 py-2 text-left font-medium text-foreground">
                  {typeof h === "string" ? h : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, ri) => (
              <tr key={ri} className="border-t border-border">
                {Array.isArray(row)
                  ? row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-foreground/85">
                        {typeof cell === "string" ? cell : ""}
                      </td>
                    ))
                  : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
}

export function RichContentViewer({
  batchId,
  lessonId,
}: {
  batchId: string;
  lessonId: string;
}) {
  const { data, isLoading, isError } = useRichContent(batchId, lessonId, true);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <AlertCircle className="size-7 text-destructive/60" />
        <p className="text-sm text-muted-foreground">Content could not be loaded.</p>
      </div>
    );
  }

  if (data.blocks.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        This lesson has no content yet.
      </p>
    );
  }

  return (
    <article className="mx-auto max-w-2xl">
      {data.blocks.map((block, i) => (
        <RichBlockRenderer key={i} block={block} />
      ))}
    </article>
  );
}
