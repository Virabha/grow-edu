import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogToolbarClearButtonClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

interface CatalogToolbarClearButtonProps {
  onClick: () => void;
  className?: string;
}

export function CatalogToolbarClearButton({
  onClick,
  className,
}: CatalogToolbarClearButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-label="Clear filters"
      className={cn(catalogToolbarClearButtonClass, className)}
    >
      <X className="size-3.5" />
    </Button>
  );
}
