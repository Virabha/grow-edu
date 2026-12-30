import { cn } from "@/lib/utils";

const DELIVERY: Record<string, { label: string; className: string }> = {
  LIVE: { label: "Live", className: "bg-(--h-live) text-(--h-on-live)" },
  HYBRID: { label: "Live + recorded", className: "bg-(--h-hybrid) text-(--h-on-hybrid)" },
  RECORDED: { label: "Recorded", className: "bg-(--h-recorded) text-(--h-forest)" },
};

export function DeliveryBadge({ mode, className }: { mode: string; className?: string }) {
  const delivery = DELIVERY[mode];
  if (!delivery) return null;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap",
        delivery.className,
        className,
      )}
    >
      {delivery.label}
    </span>
  );
}
