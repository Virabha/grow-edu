import type { ReactNode } from "react";
import { EmptyState } from "@/components/ui/empty-state";

interface CatalogEmptyProps {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function CatalogEmpty({
  icon,
  title,
  description,
  action,
  className,
}: CatalogEmptyProps) {
  return (
    <EmptyState
      icon={icon}
      title={title}
      description={description}
      action={action}
      className={className}
    />
  );
}
