import type { LanguageEntry, VisibleAssertion } from "@/lib/api/services/coding";

export function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

export function buildPreviewSrcdoc(
  codes: Record<string, string>,
  languages: LanguageEntry[],
): string {
  if (languages.length === 0) return "";

  if (languages.length === 1) {
    const lang = languages[0];
    if (lang === undefined) return "";
    return codes[lang.language] ?? lang.starterCode;
  }

  const htmlEntry = languages.find((l) => l.language.toLowerCase() === "html");
  const cssEntry = languages.find((l) => l.language.toLowerCase() === "css");
  const jsEntry = languages.find((l) =>
    ["js", "javascript"].includes(l.language.toLowerCase()),
  );

  const html = htmlEntry ? (codes[htmlEntry.language] ?? htmlEntry.starterCode) : "";
  const css = cssEntry ? (codes[cssEntry.language] ?? cssEntry.starterCode) : "";
  const js = jsEntry ? (codes[jsEntry.language] ?? jsEntry.starterCode) : "";

  return [
    "<!DOCTYPE html>",
    "<html>",
    "<head>",
    '<meta charset="utf-8">',
    `<style>${css}</style>`,
    "</head>",
    "<body>",
    html,
    `<script>${js}</script>`,
    "</body>",
    "</html>",
  ].join("\n");
}

export function buildAssertionSrcdoc(
  codes: Record<string, string>,
  languages: LanguageEntry[],
  assertions: VisibleAssertion[],
): string {
  const base = buildPreviewSrcdoc(codes, languages);
  const payload = assertions.map((a) => ({ ordinal: a.ordinal, script: a.script }));
  const json = safeJsonForScript(payload);

  const injected =
    `<script>` +
    `(function(){` +
    `var _a=${json};` +
    `var _p=[];` +
    `function _run(){` +
    `_a.forEach(function(a){` +
    `var ok=false;` +
    `try{ok=!!(new Function(a.script)());}catch(_e){}` +
    `if(ok)_p.push(a.ordinal);` +
    `});` +
    `window.parent.postMessage({type:"GROTUTOR_ASSERTION_RESULTS",passedOrdinals:_p},"*");` +
    `}` +
    `if(document.readyState==="loading"){` +
    `document.addEventListener("DOMContentLoaded",function(){setTimeout(_run,200);});` +
    `}else{` +
    `setTimeout(_run,200);` +
    `}` +
    `})();` +
    `</script>`;

  const closeBody = base.lastIndexOf("</body>");
  if (closeBody !== -1) {
    return base.slice(0, closeBody) + injected + base.slice(closeBody);
  }
  return base + injected;
}
