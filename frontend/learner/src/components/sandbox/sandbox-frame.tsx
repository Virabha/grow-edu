"use client";

import { useEffect, useRef, useState } from "react";
import type { LanguageEntry } from "@/lib/api/services/coding";
import { buildPreviewSrcdoc } from "./srcdoc";

interface SandboxFrameProps {
  codes: Record<string, string>;
  languages: LanguageEntry[];
  debounceMs?: number;
  title: string;
  className?: string;
}

export function SandboxFrame({
  codes,
  languages,
  debounceMs = 500,
  title,
  className,
}: SandboxFrameProps) {
  const [srcdoc, setSrcdoc] = useState<string>("");
  const timerRef = useRef<number>(0);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setSrcdoc(buildPreviewSrcdoc(codes, languages));
    }, debounceMs);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [codes, languages, debounceMs]);

  return (
    <iframe
      title={title}
      sandbox="allow-scripts"
      srcDoc={srcdoc}
      className={className}
    />
  );
}
