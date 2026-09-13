import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  illustration?: string;
  action?: { label: string; onClick: () => void } | ReactNode;
  className?: string;
  /** When false, keep compact padding for card/inline embeds. Default fills list regions. */
  fill?: boolean;
}

function isActionConfig(
  action: EmptyStateProps["action"],
): action is { label: string; onClick: () => void } {
  return (
    typeof action === "object" &&
    action !== null &&
    "label" in action &&
    "onClick" in action &&
    typeof action.onClick === "function"
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  fill = true,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-2 rounded-md border border-dashed border-border bg-muted/20 px-6 text-center",
        fill
          ? "min-h-0 flex-1 self-stretch py-10"
          : "py-8",
        className,
      )}
    >
      {icon ? (
        <div className="grid size-10 place-items-center rounded-md bg-muted text-muted-foreground [&>svg]:size-5">
          {icon}
        </div>
      ) : null}
      <h3 className="text-sm font-semibold tracking-tight">{title}</h3>
      {description ? (
        <p className="max-w-sm text-pretty text-xs text-muted-foreground sm:text-sm">
          {description}
        </p>
      ) : null}
      {action ? (
        <div className="mt-1">
          {isActionConfig(action) ? (
            <Button type="button" size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          ) : (
            action
          )}
        </div>
      ) : null}
    </div>
  );
}
