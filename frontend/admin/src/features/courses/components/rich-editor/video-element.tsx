"use client";

import { PlateElement, type PlateElementProps } from "platejs/react";
import { toEmbedUrl } from "./media-url";

export function VideoElement(props: PlateElementProps) {
  const url = typeof props.element.url === "string" ? props.element.url : "";
  const title =
    typeof props.element.title === "string" ? props.element.title : "Video";
  const embed = toEmbedUrl(url);

  return (
    <PlateElement {...props}>
      <div contentEditable={false} className="my-3">
        {!url ? (
          <span className="text-xs text-muted-foreground">
            This video has no source.
          </span>
        ) : embed.kind === "iframe" ? (
          <div className="aspect-video w-full overflow-hidden rounded-md border border-border bg-black">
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
            className="w-full rounded-md border border-border bg-black"
          />
        )}
      </div>
      {props.children}
    </PlateElement>
  );
}
