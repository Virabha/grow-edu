"use client";

import { useCallback, useEffect, useRef } from "react";
import type { LanguageEntry, VisibleAssertion } from "@/lib/api/services/coding";
import { buildAssertionSrcdoc } from "./srcdoc";

const RESULT_TYPE = "GROTUTOR_ASSERTION_RESULTS";

interface AssertionRunnerProps {
  codes: Record<string, string>;
  languages: LanguageEntry[];
  assertions: VisibleAssertion[];
  runKey: number;
  timeoutMs?: number;
  onResult: (passedOrdinals: number[]) => void;
  onTimeout: () => void;
}

export function AssertionRunner({
  codes,
  languages,
  assertions,
  runKey,
  timeoutMs = 5000,
  onResult,
  onTimeout,
}: AssertionRunnerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const timerRef = useRef<number>(0);
  const onResultRef = useRef(onResult);
  const onTimeoutRef = useRef(onTimeout);

  useEffect(() => {
    onResultRef.current = onResult;
  });
  useEffect(() => {
    onTimeoutRef.current = onTimeout;
  });

  const handleMessage = useCallback((event: MessageEvent) => {
    if (event.source !== iframeRef.current?.contentWindow) return;
    const data: unknown = event.data;
    if (typeof data !== "object" || data === null) return;
    const obj = data as Record<string, unknown>;
    if (obj["type"] !== RESULT_TYPE) return;
    const raw = obj["passedOrdinals"];
    const passedOrdinals = Array.isArray(raw)
      ? raw.filter((v): v is number => typeof v === "number")
      : [];
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = 0;
    }
    onResultRef.current(passedOrdinals);
  }, []);

  useEffect(() => {
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [handleMessage]);

  useEffect(() => {
    if (runKey === 0) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0;
      onTimeoutRef.current();
    }, timeoutMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [runKey, timeoutMs]);

  const srcdoc = runKey > 0 ? buildAssertionSrcdoc(codes, languages, assertions) : "";

  return (
    <iframe
      key={runKey}
      ref={iframeRef}
      title="Assertion runner"
      aria-hidden="true"
      sandbox="allow-scripts"
      srcDoc={srcdoc}
      style={{ display: "none", width: 0, height: 0, position: "absolute" }}
    />
  );
}
