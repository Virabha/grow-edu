"use client";
import { useEffect, useRef, useState } from "react";

function TestA({ problemId, language }: { problemId: string; language: string }) {
  const [code, setCode] = useState("");
  const loadedForLanguage = useRef<string | null>(null);
  const lastPersisted = useRef<string | null>(null);
  const draft = { sourceCode: "hello" };
  const run = { status: "COMPLETE" };
  const [consoleTab, setConsoleTab] = useState<"cases"|"result">("cases");
  const [consoleOpen, setConsoleOpen] = useState(true);

  useEffect(() => {
    if (draft === undefined) return;
    if (loadedForLanguage.current === language) return;
    loadedForLanguage.current = language;
    lastPersisted.current = draft.sourceCode;
    setCode(draft.sourceCode);
  }, [draft, language]);

  useEffect(() => {
    if (run?.status === "COMPLETE") {
      setConsoleTab("result");
      setConsoleOpen(true);
    }
  }, [run?.status]);

  return <div>{code}{consoleTab}{consoleOpen ? "open" : "closed"}</div>;
}

export default TestA;
