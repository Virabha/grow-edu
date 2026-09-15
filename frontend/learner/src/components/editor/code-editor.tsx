"use client";

import { useEffect, useRef, useState } from "react";
import ReactCodeMirror, { EditorView } from "@uiw/react-codemirror";
import type { Extension } from "@uiw/react-codemirror";
import { oneDark } from "@codemirror/theme-one-dark";

async function resolveLanguageExtension(lang: string): Promise<Extension | null> {
  const lc = lang.toLowerCase();
  if (lc === "javascript" || lc === "js") {
    const { javascript } = await import("@codemirror/lang-javascript");
    return javascript();
  }
  if (lc === "typescript" || lc === "ts") {
    const { javascript } = await import("@codemirror/lang-javascript");
    return javascript({ typescript: true });
  }
  if (lc === "python" || lc === "py") {
    const { python } = await import("@codemirror/lang-python");
    return python();
  }
  if (lc === "html") {
    const { html } = await import("@codemirror/lang-html");
    return html();
  }
  if (lc === "css") {
    const { css } = await import("@codemirror/lang-css");
    return css();
  }
  if (lc === "java") {
    const { java } = await import("@codemirror/lang-java");
    return java();
  }
  if (lc === "cpp" || lc === "c++") {
    const { cpp } = await import("@codemirror/lang-cpp");
    return cpp();
  }
  if (lc === "sql") {
    const { sql } = await import("@codemirror/lang-sql");
    return sql();
  }
  return null;
}

const editorFont = EditorView.theme({
  "&": { fontSize: "13.5px" },
});

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: string;
  className?: string;
}

export function CodeEditor({ value, onChange, language, className }: CodeEditorProps) {
  const [extensions, setExtensions] = useState<Extension[]>([
    EditorView.lineWrapping,
    editorFont,
  ]);
  const activeRef = useRef(true);

  useEffect(() => {
    activeRef.current = true;
    resolveLanguageExtension(language).then((ext) => {
      if (!activeRef.current) return;
      setExtensions(
        ext !== null
          ? [EditorView.lineWrapping, editorFont, ext]
          : [EditorView.lineWrapping, editorFont],
      );
    });
    return () => {
      activeRef.current = false;
    };
  }, [language]);

  return (
    <ReactCodeMirror
      value={value}
      onChange={onChange}
      theme={oneDark}
      extensions={extensions}
      height="100%"
      className={className}
    />
  );
}
