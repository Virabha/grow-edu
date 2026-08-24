import type { ComponentProps } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

type SessionJoinButtonProps = Omit<
  ComponentProps<typeof Button>,
  "asChild" | "children" | "onClick" | "type"
> & {
  batchId: string;
  sessionId: string;
  label: string;
};

/**
 * Opens the protected Groedu classroom in a separate tab. That screen performs
 * the authenticated provider exchange and either embeds the hosted room or
 * forwards an external live stream to its unchanged URL.
 */
export function SessionJoinButton({
  batchId,
  sessionId,
  label,
  ...buttonProps
}: SessionJoinButtonProps) {
  return (
    <Button {...buttonProps} asChild>
      <a
        href={`/live-class/${encodeURIComponent(batchId)}/${encodeURIComponent(sessionId)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <ExternalLink className="size-3.5" />
        {label}
      </a>
    </Button>
  );
}
