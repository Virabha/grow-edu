"use client";

import { createContext, Fragment, useContext, type ReactNode } from "react";
import { Paperclip, Download } from "lucide-react";
import { toEmbedUrl, formatBytes } from "@/lib/media-embed";
import {
  isRichElement,
  isRichText,
  type RichElement,
  type RichNode,
  type RichTextLeaf,
} from "@/lib/rich-document";

const SAFE_URL_SCHEMES = ["http:", "https:", "mailto:", "tel:"];

function safeUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  try {
    const parsed = new URL(trimmed, "https://placeholder.invalid");
    return SAFE_URL_SCHEMES.includes(parsed.protocol) ? trimmed : undefined;
  } catch {
    return undefined;
  }
}

const InlineQuestionContext = createContext<
  ((questionId: string) => ReactNode) | null
>(null);

interface RichDocumentViewProps {
  value: RichNode[] | null | undefined;
  className?: string;
  renderInlineQuestion?: (questionId: string) => ReactNode;
}

export function RichDocumentView({
  value,
  className,
  renderInlineQuestion,
}: RichDocumentViewProps) {
  if (!value || value.length === 0) return null;

  return (
    <InlineQuestionContext.Provider value={renderInlineQuestion ?? null}>
      <div className={className}>
        {value.map((node, index) => (
          <RenderNode key={index} node={node} />
        ))}
      </div>
    </InlineQuestionContext.Provider>
  );
}

function RenderNode({ node }: { node: RichNode }): ReactNode {
  if (isRichText(node)) return <RenderLeaf leaf={node} />;
  if (!isRichElement(node)) return null;
  return <RenderElement element={node} />;
}

function RenderChildren({ nodes }: { nodes: RichNode[] }): ReactNode {
  return (
    <>
      {(nodes ?? []).map((child, index) => (
        <RenderNode key={index} node={child} />
      ))}
    </>
  );
}

function InlineQuestionSlot({ questionId }: { questionId: string }) {
  const render = useContext(InlineQuestionContext);
  if (!questionId || !render) return null;
  return render(questionId);
}

function RenderLeaf({ leaf }: { leaf: RichTextLeaf }): ReactNode {
  if (leaf.text === "") return null;

  let content: ReactNode = leaf.text;
  if (leaf.bold) content = <strong>{content}</strong>;
  if (leaf.italic) content = <em>{content}</em>;
  if (leaf.underline) content = <u>{content}</u>;
  if (leaf.strikethrough) content = <s>{content}</s>;
  if (leaf.code) {
    content = (
      <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]">
        {content}
      </code>
    );
  }
  return <Fragment>{content}</Fragment>;
}

function RenderElement({ element }: { element: RichElement }): ReactNode {
  const children = <RenderChildren nodes={element.children} />;

  switch (element.type) {
    case "h1":
      return <h1 className="mt-6 mb-3 text-2xl font-semibold">{children}</h1>;
    case "h2":
      return <h2 className="mt-5 mb-2 text-xl font-semibold">{children}</h2>;
    case "h3":
      return <h3 className="mt-4 mb-2 text-lg font-semibold">{children}</h3>;
    case "blockquote":
      return (
        <blockquote className="my-4 border-l-2 border-border pl-4 italic text-muted-foreground">
          {children}
        </blockquote>
      );
    case "ul":
      return <ul className="my-3 list-disc space-y-1 pl-6">{children}</ul>;
    case "ol":
      return <ol className="my-3 list-decimal space-y-1 pl-6">{children}</ol>;
    case "li":
      return <li>{children}</li>;
    case "lic":
      return <Fragment>{children}</Fragment>;
    case "a":
      return (
        <a
          href={safeUrl(element.url)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline underline-offset-2"
        >
          {children}
        </a>
      );
    case "img": {
      const src = safeUrl(element.url);
      return src ? (
        <img
          src={src}
          alt=""
          className="my-4 max-w-full rounded-md"
          loading="lazy"
        />
      ) : null;
    }
    case "video": {
      const src = safeUrl(element.url);
      if (!src) return null;
      const embed = toEmbedUrl(src);
      const title =
        typeof element.title === "string" && element.title ? element.title : "Video";
      return embed.kind === "iframe" ? (
        <div className="my-4 aspect-video w-full overflow-hidden rounded-md bg-black">
          <iframe
            src={embed.src}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
          />
        </div>
      ) : (
        <video
          src={embed.src}
          controls
          preload="metadata"
          className="my-4 w-full rounded-md bg-black"
        />
      );
    }
    case "file": {
      const href = safeUrl(element.url);
      if (!href) return null;
      const name =
        typeof element.name === "string" && element.name ? element.name : "Attachment";
      const size = typeof element.size === "number" ? formatBytes(element.size) : "";
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="my-4 flex items-center gap-3 rounded-md border border-border bg-muted/30 px-3 py-2.5 no-underline transition-colors hover:border-primary/40"
        >
          <Paperclip className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-foreground">
              {name}
            </span>
            {size && (
              <span className="block text-xs text-muted-foreground">{size}</span>
            )}
          </span>
          <Download className="size-4 shrink-0 text-muted-foreground" />
        </a>
      );
    }
    case "code_block":
      return (
        <pre className="my-4 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
          <code>{children}</code>
        </pre>
      );
    case "code_line":
      return (
        <>
          {children}
          {"\n"}
        </>
      );
    case "table":
      return (
        <div className="my-4 overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <tbody>{children}</tbody>
          </table>
        </div>
      );
    case "tr":
      return <tr>{children}</tr>;
    case "td":
      return <td className="border border-border px-2 py-1">{children}</td>;
    case "th":
      return (
        <th className="border border-border bg-muted px-2 py-1 text-left font-medium">
          {children}
        </th>
      );
    case "equation":
      return (
        <div className="my-4 overflow-x-auto rounded-md bg-muted/60 px-3 py-2 font-mono text-sm">
          {typeof element.texExpression === "string"
            ? element.texExpression
            : children}
        </div>
      );
    case "inline_equation":
      return (
        <span className="rounded bg-muted/60 px-1 font-mono text-[0.9em]">
          {typeof element.texExpression === "string"
            ? element.texExpression
            : children}
        </span>
      );
    case "inline_question": {
      const questionId =
        typeof element.questionId === "string" ? element.questionId : "";
      return <InlineQuestionSlot questionId={questionId} />;
    }
    case "p":
    default:
      return <p className="my-3 leading-relaxed">{children}</p>;
  }
}
