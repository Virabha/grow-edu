"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

type ThemeValue = (typeof OPTIONS)[number]["value"];

function nextTheme(current: string | undefined): ThemeValue {
  const order: ThemeValue[] = ["light", "dark", "system"];
  const index = order.indexOf((current as ThemeValue) ?? "system");
  return order[(index + 1) % order.length] ?? "system";
}

export function ThemeToggle({
  className,
  compact = false,
}: {
  className?: string;
  compact?: boolean;
}) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    const placeholderClass = compact
      ? "inline-block size-8 sm:size-9"
      : "inline-flex h-8 w-[5.5rem] rounded-lg border border-border";
    return <span className={cn(placeholderClass, className)} aria-hidden />;
  }

  if (compact) {
    const Icon =
      theme === "system"
        ? Monitor
        : resolvedTheme === "dark"
          ? Moon
          : Sun;
    const label = OPTIONS.find((o) => o.value === theme)?.label ?? "Theme";
    return (
      <button
        type="button"
        title={`Theme: ${label}`}
        aria-label={`Color theme: ${label}. Click to change.`}
        onClick={() => setTheme(nextTheme(theme))}
        className={cn(
          "press-y grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground sm:size-9",
          className,
        )}
      >
        <Icon className="size-4" />
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className={cn(
        "inline-flex h-9 items-center rounded-lg border border-border bg-card p-0.5",
        className,
      )}
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = theme === value;
        return (
          <button
            key={value}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => setTheme(value)}
            className={cn(
              "press-y inline-flex size-8 items-center justify-center rounded-md",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
          </button>
        );
      })}
    </div>
  );
}
