"use client";

import { useCallback, useMemo, useRef, useState } from "react";

export interface StepValidity {
  errors: Record<string, string>;
  hasErrors: boolean;
  report: (field: string, message: string | null) => void;
  clear: () => void;
}

export function useStepValidity(): StepValidity {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const latest = useRef(errors);
  latest.current = errors;

  const report = useCallback((field: string, message: string | null) => {
    setErrors((current) => {
      if (message === null) {
        if (!(field in current)) return current;
        const next = { ...current };
        delete next[field];
        return next;
      }
      if (current[field] === message) return current;
      return { ...current, [field]: message };
    });
  }, []);

  const clear = useCallback(() => setErrors({}), []);

  const hasErrors = useMemo(() => Object.keys(errors).length > 0, [errors]);

  return { errors, hasErrors, report, clear };
}
