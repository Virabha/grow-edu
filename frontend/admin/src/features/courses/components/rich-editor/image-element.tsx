"use client";

import { PlateElement, type PlateElementProps } from "platejs/react";

export function ImageElement(props: PlateElementProps) {
  const url = typeof props.element.url === "string" ? props.element.url : "";

  return (
    <PlateElement {...props}>
      <div contentEditable={false} className="my-3">
        {url ? (
          <img
            src={url}
            alt=""
            className="max-w-full rounded-md border border-border"
          />
        ) : (
          <span className="text-xs text-muted-foreground">
            This image has no source.
          </span>
        )}
      </div>
      {props.children}
    </PlateElement>
  );
}
