"use client";
import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  description?: string;
  value: string | number;
  icon?: LucideIcon;
  gradient?: string;
  trend?: { value: number; isPositive: boolean };
  className?: string;
}

export function StatCard({
  title,
  description,
  value,
  icon: Icon,
  trend,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "flex h-full flex-col justify-between gap-3 rounded-md border border-border bg-card p-3",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {title}
          </p>
          {description && (
            <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {Icon && (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/50 text-primary">
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <div>
        <p className="font-mono text-2xl font-semibold leading-none tracking-tight text-foreground">
          {value}
        </p>
        {trend && (
          <p
            className={cn(
              "mt-1.5 inline-flex items-center gap-1 text-xs font-medium",
              trend.isPositive ? "text-primary" : "text-destructive",
            )}
          >
            {trend.isPositive ? (
              <TrendingUp className="size-3.5" />
            ) : (
              <TrendingDown className="size-3.5" />
            )}
            {Math.abs(trend.value)}%
          </p>
        )}
      </div>
    </div>
  );
}
