"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { draftFieldError } from "../lib/draft-schema";

interface AutosavedFieldRenderProps {
  id: string;
  value: string;
  invalid: boolean;
  onChange: (next: string) => void;
  onBlur: () => void;
}

interface AutosavedFieldProps {
  name: string;
  label: string;
  hint?: string;
  required?: boolean;
  className?: string;
  initialValue: string;
  disabled?: boolean;
  parse?: (raw: string) => unknown;
  onCommit: (patch: Record<string, unknown>) => void;
  onValidity?: (field: string, message: string | null) => void;
  /** Shown when the parent validates the whole step before the field is touched. */
  externalError?: string | null;
  children: (props: AutosavedFieldRenderProps) => React.ReactNode;
}

export function AutosavedField({
  name,
  label,
  hint,
  required,
  className,
  initialValue,
  parse,
  onCommit,
  onValidity,
  externalError,
  children,
}: AutosavedFieldProps) {
  const id = `${useId()}-${name}`;
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const commitRef = useRef(onCommit);
  const validityRef = useRef(onValidity);

  commitRef.current = onCommit;
  validityRef.current = onValidity;

  useEffect(() => {
    setValue(initialValue);
  }, [initialValue]);

  const change = useCallback(
    (next: string) => {
      setValue(next);
      setDirty(true);

      const parsed = parse ? parse(next) : next;
      const message =
        required && next.trim().length === 0
          ? `${label} is required`
          : draftFieldError(name, parsed);

      setError(message);
      validityRef.current?.(name, message);

      if (message === null) commitRef.current({ [name]: parsed });
    },
    [label, name, parse, required],
  );

  const blur = useCallback(() => {
    const parsed = parse ? parse(value) : value;
    const message =
      required && value.trim().length === 0
        ? `${label} is required`
        : draftFieldError(name, parsed);
    setError(message);
    validityRef.current?.(name, message);
  }, [label, name, parse, required, value]);

  const shown = error ?? (dirty ? null : (externalError ?? null));

  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>

      {children({
        id,
        value,
        invalid: shown !== null,
        onChange: change,
        onBlur: blur,
      })}

      {shown !== null ? (
        <p
          role="alert"
          className="flex items-center gap-1 text-xs text-destructive"
        >
          <AlertCircle className="size-3 shrink-0" />
          {shown}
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
