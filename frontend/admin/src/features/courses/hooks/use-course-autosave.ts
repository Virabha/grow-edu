"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiError } from "@/lib/api/errors";

const DEBOUNCE_MS = 800;
const BACKOFF_MS = [1000, 2000, 4000];

export type AutosaveStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: number }
  | { kind: "retrying"; attempt: number }
  | { kind: "offline" }
  | { kind: "conflict"; currentVersion: string | null }
  | { kind: "readOnly"; reason: string };

export interface FieldPartition {
  valid: Record<string, unknown>;
  invalid: string[];
}

export interface CourseAutosaveOptions {
  version: string | null;
  editable: boolean;
  readOnlyReason?: string;
  partition: (patch: Record<string, unknown>) => FieldPartition;
  save: (
    patch: Record<string, unknown>,
    version: string | null,
  ) => Promise<{ version: string }>;
  onSaved?: (patch: Record<string, unknown>) => void;
}

export interface CourseAutosave {
  status: AutosaveStatus;
  heldBack: string[];
  hasPendingWork: boolean;
  set: (patch: Record<string, unknown>) => void;
  flush: () => void;
  reload: () => void;
  overwrite: () => void;
}

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function useCourseAutosave(
  options: CourseAutosaveOptions,
): CourseAutosave {
  const { version, editable, readOnlyReason, partition, save, onSaved } =
    options;

  const [status, setStatus] = useState<AutosaveStatus>({ kind: "idle" });
  const [heldBack, setHeldBack] = useState<string[]>([]);

  const pending = useRef<Record<string, unknown>>({});
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempt = useRef(0);
  const versionRef = useRef<string | null>(version);
  const optionsRef = useRef({ partition, save, onSaved });

  optionsRef.current = { partition, save, onSaved };

  useEffect(() => {
    if (version !== null) versionRef.current = version;
  }, [version]);

  const hasPendingWork = useMemo(
    () => status.kind === "saving" || status.kind === "retrying",
    [status.kind],
  );

  const run = useCallback(async () => {
    if (inFlight.current) return;

    const patch = pending.current;
    const fields = Object.keys(patch);
    if (fields.length === 0) return;

    if (isOffline()) {
      setStatus({ kind: "offline" });
      return;
    }

    pending.current = {};
    inFlight.current = true;
    setStatus({ kind: "saving" });

    try {
      const result = await optionsRef.current.save(patch, versionRef.current);
      versionRef.current = result.version;
      attempt.current = 0;
      inFlight.current = false;
      setStatus({ kind: "saved", at: Date.now() });
      optionsRef.current.onSaved?.(patch);

      if (Object.keys(pending.current).length > 0) void run();
      return;
    } catch (error) {
      inFlight.current = false;
      const api = getApiError(error, "Could not save your changes");

      if (api.statusCode === 409) {
        pending.current = { ...patch, ...pending.current };
        setStatus({
          kind: "conflict",
          currentVersion: currentVersionFrom(error),
        });
        return;
      }

      if (api.statusCode !== null && api.statusCode < 500) {
        setHeldBack((previous) => [
          ...previous.filter((field) => !fields.includes(field)),
          ...fields,
        ]);
        setStatus({ kind: "idle" });
        return;
      }

      pending.current = { ...patch, ...pending.current };

      if (isOffline()) {
        setStatus({ kind: "offline" });
        return;
      }

      const delay = BACKOFF_MS[attempt.current];
      if (delay === undefined) {
        setStatus({ kind: "idle" });
        return;
      }

      attempt.current += 1;
      setStatus({ kind: "retrying", attempt: attempt.current });
      timer.current = setTimeout(() => void run(), delay);
    }
  }, []);

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void run(), DEBOUNCE_MS);
  }, [run]);

  const set = useCallback(
    (patch: Record<string, unknown>) => {
      if (!editable) return;

      const { valid, invalid } = optionsRef.current.partition(patch);

      setHeldBack((previous) => {
        const cleared = previous.filter(
          (field) => !(field in valid) && !invalid.includes(field),
        );
        return [...cleared, ...invalid];
      });

      if (Object.keys(valid).length === 0) return;

      pending.current = { ...pending.current, ...valid };
      schedule();
    },
    [editable, schedule],
  );

  const flush = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    void run();
  }, [run]);

  const reload = useCallback(() => {
    pending.current = {};
    attempt.current = 0;
    setStatus({ kind: "idle" });
  }, []);

  const overwrite = useCallback(() => {
    if (status.kind !== "conflict") return;
    versionRef.current = status.currentVersion;
    attempt.current = 0;
    void run();
  }, [run, status]);

  useEffect(() => {
    if (!editable) {
      setStatus({
        kind: "readOnly",
        reason: readOnlyReason ?? "This course cannot be edited right now.",
      });
    } else if (status.kind === "readOnly") {
      setStatus({ kind: "idle" });
    }
  }, [editable, readOnlyReason, status.kind]);

  useEffect(() => {
    const back = () => {
      if (Object.keys(pending.current).length > 0) void run();
    };
    const gone = () => setStatus({ kind: "offline" });

    window.addEventListener("online", back);
    window.addEventListener("offline", gone);
    return () => {
      window.removeEventListener("online", back);
      window.removeEventListener("offline", gone);
    };
  }, [run]);

  useEffect(() => {
    const guard = (event: BeforeUnloadEvent) => {
      const unsaved =
        Object.keys(pending.current).length > 0 ||
        inFlight.current ||
        heldBack.length > 0;
      if (!unsaved) return;
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [heldBack.length]);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return { status, heldBack, hasPendingWork, set, flush, reload, overwrite };
}

function currentVersionFrom(error: unknown): string | null {
  if (typeof error !== "object" || error === null) return null;
  const response = (error as { response?: { data?: unknown } }).response;
  const data = response?.data;
  if (typeof data !== "object" || data === null) return null;
  const value = (data as { currentVersion?: unknown }).currentVersion;
  return typeof value === "string" ? value : null;
}
