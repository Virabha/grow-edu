"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { uploadFile } from "@/lib/api/upload";
import { getApiError } from "@/lib/api/errors";
import type { RichNode } from "@/lib/rich-document";
import { RichEditor } from "../../rich-editor/rich-editor";
import type { ItemFieldsProps } from "./shared";

interface RichContentResponse {
  blocksRich: RichNode[] | null;
}

export function ArticleItemFields({
  batchId,
  lesson,
  editable,
}: ItemFieldsProps) {
  const [value, setValue] = useState<RichNode[] | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get<RichContentResponse>(
        `/batches/${batchId}/lessons/${lesson.lessonId}/rich-content`,
      )
      .then((response) => {
        if (cancelled) return;
        setValue(response.data.blocksRich ?? null);
        setLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [batchId, lesson.lessonId]);

  const save = useCallback(
    async (next: RichNode[]) => {
      setValue(next);
      try {
        await apiClient.put(
          `/batches/${batchId}/lessons/${lesson.lessonId}/rich-content`,
          { content: toBlocks(next) },
        );
      } catch (error) {
        toast.error(
          getApiError(error, "Could not save this article").message,
        );
      }
    },
    [batchId, lesson.lessonId],
  );

  if (!loaded) {
    return <p className="text-xs text-muted-foreground">Loading the article…</p>;
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">Article</p>
      <RichEditor
        value={value}
        disabled={!editable}
        placeholder="Write the lesson. Headings, lists, code and images all work."
        uploadImage={(file) => uploadFile(file, "misc")}
        onChange={(next) => void save(next)}
        enableInlineQuestion={editable}
      />
    </div>
  );
}

function toBlocks(nodes: RichNode[]): Array<Record<string, unknown>> {
  const blocks: Array<Record<string, unknown>> = [];

  for (const node of nodes) {
    if (typeof node !== "object" || node === null || !("type" in node)) continue;
    const element = node as { type: string; [key: string]: unknown };

    if (element.type === "inline_question") {
      blocks.push({ type: "QUESTION", questionId: element.questionId });
      continue;
    }
    if (element.type === "code_block") {
      blocks.push({
        type: "CODE",
        language: typeof element.lang === "string" ? element.lang : "",
        code: textOf(element),
      });
      continue;
    }
    if (element.type === "equation") {
      blocks.push({
        type: "MATH",
        latex:
          typeof element.texExpression === "string" ? element.texExpression : "",
      });
      continue;
    }
    if (element.type === "img") {
      blocks.push({
        type: "IMAGE",
        fileId: typeof element.url === "string" ? element.url : "",
      });
      continue;
    }

    const text = textOf(element);
    if (text.length > 0) blocks.push({ type: "TEXT", text });
  }

  return blocks.length > 0 ? blocks : [{ type: "TEXT", text: "" }];
}

function textOf(node: unknown): string {
  if (typeof node !== "object" || node === null) return "";
  if ("text" in node) return String((node as { text: unknown }).text ?? "");
  const children = (node as { children?: unknown }).children;
  if (!Array.isArray(children)) return "";
  return children.map(textOf).join("");
}
