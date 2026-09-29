"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

export const UNLIMITED_ATTEMPTS = 0;

export function isUnlimitedAttempts(value: number): boolean {
  return Number.isFinite(value) ? value <= UNLIMITED_ATTEMPTS : true;
}

export function describeAttemptLimit(maxAttempts: number): string {
  if (isUnlimitedAttempts(maxAttempts)) return "Unlimited attempts";
  return `Max ${maxAttempts} attempt${maxAttempts === 1 ? "" : "s"}`;
}

interface MaxAttemptsFieldProps {
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
  disabled?: boolean;
  inputClassName?: string;
  labelClassName?: string;
  idPrefix: string;
}

export function MaxAttemptsField({
  value,
  onChange,
  onBlur,
  disabled = false,
  inputClassName,
  labelClassName,
  idPrefix,
}: MaxAttemptsFieldProps) {
  const unlimited = isUnlimitedAttempts(value);
  const checkboxId = `${idPrefix}-unlimited-attempts`;

  return (
    <FormItem>
      <FormLabel className={labelClassName}>Max attempts</FormLabel>
      <FormControl>
        <Input
          type="number"
          min={1}
          value={unlimited ? "" : String(value)}
          placeholder={unlimited ? "Unlimited" : undefined}
          disabled={disabled || unlimited}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange(Number.isFinite(next) && next > 0 ? next : 1);
          }}
          onBlur={onBlur}
          className={inputClassName}
        />
      </FormControl>
      <label
        htmlFor={checkboxId}
        className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground"
      >
        <Checkbox
          id={checkboxId}
          checked={unlimited}
          disabled={disabled}
          onCheckedChange={(checked) =>
            onChange(checked === true ? UNLIMITED_ATTEMPTS : 1)
          }
        />
        Allow unlimited re-attempts
      </label>
      <FormMessage />
    </FormItem>
  );
}
