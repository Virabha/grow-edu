"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getApiError } from "@/lib/api/errors";

const DEBOUNCE_MS = 800;
const SERVER_BACKOFF_MS = [1000, 2000, 4000];
const RATE_LIMIT_BACKOFF_MS = [2000, 5000, 10000, 20000];

export type AutosaveStatus =
  | { kind: "idle" }
  | { kind: "pending" }
  | { kind: "saving" }
  | { kind: "saved"; at: number }
  | { kind: "retrying"; attempt: number; rateLimited: boolean }
  | { kind: "offline" }
  | { kind: "conflict"; currentVersion: string | null }
  | { kind: "error"; message: string }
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
  flush: () => Promise<void>;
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
  const [queued, setQueued] = useState(0);

  const pending = useRef<Record<string, unknown>>({});
  const inFlight = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const attempt = useRef(0);
  const rateLimited = useRef(false);
  const alive = useRef(true);
  const versionRef = useRef<string | null>(version);
  const optionsRef = useRef({ partition, save, onSaved });

  optionsRef.current = { partition, save, onSaved };

  useEffect(() => {
    if (version !== null) versionRef.current = version;
  }, [version]);

  const statusRef = useRef<AutosaveStatus>(status);
  statusRef.current = status;

  const publish = useCallback((next: AutosaveStatus) => {
    if (!alive.current) return;
    if (statusRef.current.kind === "conflict" && next.kind === "pending") {
      return;
    }
    statusRef.current = next;
    setStatus(next);
  }, []);

  const trackQueue = useCallback(() => {
    if (!alive.current) return;
    setQueued(Object.keys(pending.current).length);
  }, []);

  const run = useCallback(async (): Promise<void> => {
    if (inFlight.current) return;

    const patch = pending.current;
    const fields = Object.keys(patch);
    if (fields.length === 0) return;

    if (isOffline()) {
      publish({ kind: "offline" });
      return;
    }

    pending.current = {};
    trackQueue();
    inFlight.current = true;
    publish({ kind: "saving" });

    try {
      const result = await optionsRef.current.save(patch, versionRef.current);
      versionRef.current = result.version;
      attempt.current = 0;
      rateLimited.current = false;
      inFlight.current = false;
      optionsRef.current.onSaved?.(patch);

      if (Object.keys(pending.current).length > 0) {
        publish({ kind: "pending" });
        await run();
        return;
      }

      publish({ kind: "saved", at: Date.now() });
      return;
    } catch (error) {
      inFlight.current = false;
      const api = getApiError(error, "Could not save your changes");

      if (api.statusCode === 409) {
        pending.current = { ...patch, ...pending.current };
        trackQueue();
        publish({
          kind: "conflict",
          currentVersion: currentVersionFrom(error),
        });
        return;
      }

      const code = api.statusCode;
      const retryable = code === null || code === 429 || code >= 500;

      if (!retryable) {
        setHeldBack((previous) => [
          ...previous.filter((field) => !fields.includes(field)),
          ...fields,
        ]);
        publish({ kind: "error", message: api.message });
        return;
      }

      pending.current = { ...patch, ...pending.current };
      trackQueue();

      if (isOffline()) {
        publish({ kind: "offline" });
        return;
      }

      const limited = code === 429;
      if (limited !== rateLimited.current) {
        rateLimited.current = limited;
        attempt.current = 0;
      }

      const schedule = limited ? RATE_LIMIT_BACKOFF_MS : SERVER_BACKOFF_MS;
      const delay = schedule[attempt.current];
      if (delay === undefined) {
        publish({
          kind: "error",
          message: limited
            ? "We are saving too often for the server to keep up. Your last edits are not saved yet — try again in a moment."
            : api.message,
        });
        return;
      }

      attempt.current += 1;
      publish({
        kind: "retrying",
        attempt: attempt.current,
        rateLimited: limited,
      });
      timer.current = setTimeout(() => void run(), delay);
    }
  }, [publish, trackQueue]);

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
      trackQueue();
      publish({ kind: "pending" });
      schedule();
    },
    [editable, publish, schedule, trackQueue],
  );

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    await run();
  }, [run]);

  const reload = useCallback(() => {
    pending.current = {};
    attempt.current = 0;
    rateLimited.current = false;
    trackQueue();
    publish({ kind: "idle" });
  }, [publish, trackQueue]);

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
    const gone = () => publish({ kind: "offline" });

    window.addEventListener("online", back);
    window.addEventListener("offline", gone);
    return () => {
      window.removeEventListener("online", back);
      window.removeEventListener("offline", gone);
    };
  }, [publish, run]);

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

  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    alive.current = true;
    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (Object.keys(pending.current).length > 0) {
        void runRef.current();
      }
      alive.current = false;
    };
  }, []);

  const hasPendingWork = useMemo(
    () =>
      queued > 0 ||
      status.kind === "saving" ||
      status.kind === "pending" ||
      status.kind === "retrying" ||
      status.kind === "error" ||
      status.kind === "conflict",
    [queued, status.kind],
  );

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
