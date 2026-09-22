import { catalogContainerClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

export function LandingSection({
  labelledBy,
  label,
  children,
  className,
  insetClassName,
}: {
  labelledBy?: string;
  label?: string;
  children: React.ReactNode;
  className?: string;
  insetClassName?: string;
}) {
  return (
    <section
      className={cn("bg-background py-12 md:py-16", className)}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
    >
      <div className={cn(catalogContainerClass, insetClassName)}>{children}</div>
    </section>
  );
}
