import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export function RatingStars({
  value,
  size = "sm",
}: {
  value: number;
  size?: "sm" | "md";
}) {
  const icon = size === "md" ? "size-3.5" : "size-3";
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={cn(
            icon,
            n <= value
              ? "fill-foreground text-foreground"
              : "fill-none text-muted-foreground/35",
          )}
        />
      ))}
    </span>
  );
}
