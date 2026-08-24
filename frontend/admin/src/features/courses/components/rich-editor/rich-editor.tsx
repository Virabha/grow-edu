"use client";

import { useCallback, useMemo } from "react";
import type { Value } from "platejs";
import { Plate, PlateContent, usePlateEditor } from "platejs/react";
import { cn } from "@/lib/utils";
import { EMPTY_RICH_DOCUMENT, type RichNode } from "@/lib/rich-document";
import { richEditorPlugins } from "./plugins";
import { RichEditorToolbar } from "./toolbar";

const DEFAULT_MAX_HEIGHT =
  "max-h-64 sm:max-h-80 md:max-h-96";

interface RichEditorProps {
  value: RichNode[] | null;
  disabled?: boolean;
  placeholder?: string;
  uploadImage?: (file: File) => Promise<string>;
  onChange: (value: RichNode[]) => void;
  /** Override default responsive max-height (toolbar + content). */
  maxHeightClassName?: string;
  className?: string;
  enableInlineQuestion?: boolean;
}

export function RichEditor({
  value,
  disabled,
  placeholder = "Write the description learners will read…",
  uploadImage,
  onChange,
  maxHeightClassName = DEFAULT_MAX_HEIGHT,
  className,
  enableInlineQuestion,
}: RichEditorProps) {
  const initialValue = useMemo<Value>(() => {
    if (!value || value.length === 0) return EMPTY_RICH_DOCUMENT as Value;
    return value as Value;
  }, [value]);

  const editor = usePlateEditor({
    plugins: richEditorPlugins,
    value: initialValue,
    readOnly: disabled,
  });

  const handleChange = useCallback(
    ({ value: next }: { value: Value }) => {
      onChange(next as RichNode[]);
    },
    [onChange],
  );

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring",
        maxHeightClassName,
        disabled && "opacity-70",
        className,
      )}
    >
      <Plate editor={editor} onChange={handleChange} readOnly={disabled}>
        <div className="flex min-h-0 flex-1 flex-col">
          {!disabled && (
            <RichEditorToolbar
              editor={editor}
              uploadImage={uploadImage}
              enableInlineQuestion={enableInlineQuestion}
            />
          )}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <PlateContent
              readOnly={disabled}
              placeholder={placeholder}
              className={cn(
                "min-h-56 px-3 py-3 text-sm outline-none",
                "[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-2xl [&_h1]:font-semibold",
                "[&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold",
                "[&_h3]:mt-3 [&_h3]:mb-1.5 [&_h3]:text-base [&_h3]:font-semibold",
                "[&_p]:my-2 [&_p]:leading-relaxed",
                "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6",
                "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6",
                "[&_blockquote]:my-3 [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
                "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-2",
                "[&_pre]:my-3 [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs",
                "[&_table]:my-3 [&_table]:w-full [&_table]:border-collapse",
                "[&_td]:border [&_td]:border-border [&_td]:px-2 [&_td]:py-1",
                "[&_th]:border [&_th]:border-border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1 [&_th]:font-medium",
                "[&_img]:my-3 [&_img]:max-w-full [&_img]:rounded-md",
              )}
            />
          </div>
        </div>
      </Plate>
    </div>
  );
}
