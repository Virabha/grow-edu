"use client";

import { useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { draftFieldError } from "../lib/draft-schema";

interface AutosavedFieldProps {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: (props: {
    id: string;
    invalid: boolean;
    onValueChange: (value: unknown) => void;
  }) => React.ReactNode;
  onCommit: (patch: Record<string, unknown>) => void;
}

export function AutosavedField({
  name,
  label,
  hint,
  required,
  className,
  children,
  onCommit,
}: AutosavedFieldProps) {
  const [error, setError] = useState<string | null>(null);
  const id = useRef(`field-${name}`).current;

  function onValueChange(value: unknown) {
    const message = draftFieldError(name, value);
    setError(message);
    onCommit({ [name]: value });
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>

      {children({ id, invalid: error !== null, onValueChange })}

      {error ? (
        <p
          role="alert"
          className="flex items-center gap-1 text-xs text-destructive"
        >
          <AlertCircle className="size-3" />
          {error} — not saved
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
