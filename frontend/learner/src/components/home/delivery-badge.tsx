import { cn } from "@/lib/utils";

const DELIVERY: Record<string, { label: string; className: string }> = {
  LIVE: { label: "Live", className: "bg-[#ffe3dc] text-[#a32a0c]" },
  HYBRID: { label: "Live + recorded", className: "bg-[#e7defc] text-[#4b23a0]" },
  RECORDED: { label: "Recorded", className: "bg-[#dcf3e4] text-[#0d5c33]" },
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
