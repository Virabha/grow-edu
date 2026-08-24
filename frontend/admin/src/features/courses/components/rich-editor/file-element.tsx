"use client";

import { PlateElement, type PlateElementProps } from "platejs/react";
import { Paperclip, Download } from "lucide-react";
import { formatBytes } from "./media-url";

export function FileElement(props: PlateElementProps) {
  const url = typeof props.element.url === "string" ? props.element.url : "";
  const name =
    typeof props.element.name === "string" && props.element.name
      ? props.element.name
      : "Attachment";
  const size = typeof props.element.size === "number" ? props.element.size : 0;
  const readableSize = formatBytes(size);

  return (
    <PlateElement {...props}>
      <div contentEditable={false} className="my-3">
        <a
          href={url || undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-md border border-border bg-muted/30 px-3 py-2.5 no-underline transition-colors hover:border-primary/40 hover:bg-muted/50"
        >
          <Paperclip className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium text-foreground">
              {name}
            </span>
            {readableSize && (
              <span className="block text-xs text-muted-foreground">
                {readableSize}
              </span>
            )}
          </span>
          <Download className="size-4 shrink-0 text-muted-foreground" />
        </a>
      </div>
      {props.children}
    </PlateElement>
  );
}
