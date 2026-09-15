import { RichDocumentView } from "@/components/rich-document-view";
import type { RichNode } from "@/lib/rich-document";
import type { ContentBlock } from "@/lib/api/services/coding";

export function ContentBlockItem({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "TEXT":
      return (
        <p className="text-[15px] leading-relaxed text-foreground">{block.text}</p>
      );
    case "MATH":
      return (
        <pre className="overflow-x-auto rounded bg-muted px-3 py-2 font-mono text-sm whitespace-pre-wrap">
          {block.latex}
        </pre>
      );
    case "CODE":
      return (
        <pre className="overflow-x-auto rounded bg-muted px-3 py-2 font-mono text-sm">
          <code data-language={block.language}>{block.code}</code>
        </pre>
      );
    case "IMAGE":
      return (
        <div className="flex items-center gap-2 rounded border border-border px-3 py-2 text-sm text-muted-foreground">
          <span className="truncate">{block.alt ?? block.fileId}</span>
        </div>
      );
  }
}

export function ContentBlockList({
  blocks,
  rich,
}: {
  blocks: ContentBlock[];
  rich?: RichNode[] | null;
}) {
  if (rich && rich.length > 0) {
    return (
      <RichDocumentView
        value={rich}
        className="text-[15px] leading-relaxed text-foreground [&>*:first-child]:mt-0 [&>*:last-child]:mb-0"
      />
    );
  }

  return (
    <div className="space-y-2">
      {blocks.map((block, i) => (
        <ContentBlockItem key={i} block={block} />
      ))}
    </div>
  );
}
