"use client";

import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { catalogEmptyClass } from "@/components/catalog/catalog-ui";
import { cn } from "@/lib/utils";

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
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(catalogEmptyClass, className)}
    >
      <div className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground/55">
        {icon}
      </div>
      <p className="font-display text-base font-medium">{title}</p>
      <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </motion.div>
  );
}
