"use client";

import { PlateElement, type PlateElementProps } from "platejs/react";

export function InlineQuestionElement(props: PlateElementProps) {
  const questionId =
    typeof props.element.questionId === "string"
      ? props.element.questionId
      : "";

  return (
    <PlateElement {...props} as="span">
      <span
        contentEditable={false}
        className="inline-flex cursor-default select-none items-center rounded border border-primary/30 bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-primary"
      >
        Q:{questionId || "?"}
      </span>
      {props.children}
    </PlateElement>
  );
}
