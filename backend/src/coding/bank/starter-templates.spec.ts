import {
  hasStarterTemplate,
  isLegacySignatureStarter,
  starterTemplateFor,
} from "./starter-templates";
import { JUDGE0_LANGUAGES } from "../execution/judge0-languages";

const STDIN_HINT =
  /stdin|readFileSync\(0|readAllBytes|readLine|ReadToEnd|cin|getchar|file_get_contents|readDataToEndOfFile|\$\(cat\)/i;

describe("starterTemplateFor", () => {
  const covered = JUDGE0_LANGUAGES.map((entry) => entry.key).filter(
    (key) => key !== "sql",
  );

  it.each(covered)("gives %s a stdin-reading skeleton", (key) => {
    const template = starterTemplateFor(key);
    expect(template.length).toBeGreaterThan(0);
    expect(template).toMatch(STDIN_HINT);
  });

  it.each(covered)("never ships %s a legacy signature-only starter", (key) => {
    expect(isLegacySignatureStarter(starterTemplateFor(key))).toBe(false);
  });

  it("is case insensitive", () => {
    expect(starterTemplateFor("Python")).toBe(starterTemplateFor("python"));
  });

  it("returns an empty string for a language it does not model", () => {
    expect(starterTemplateFor("sql")).toBe("");
    expect(starterTemplateFor("brainfuck")).toBe("");
    expect(hasStarterTemplate("brainfuck")).toBe(false);
  });
});

describe("isLegacySignatureStarter", () => {
  it("flags the old python signature-only starter", () => {
    expect(isLegacySignatureStarter("def solve(a, b):\n    pass\n")).toBe(true);
  });

  it("flags the old javascript signature-only starter", () => {
    expect(
      isLegacySignatureStarter("function solve(a, b) {\n  return 0;\n}\n"),
    ).toBe(true);
  });

  it("does not flag a starter that already reads stdin", () => {
    expect(
      isLegacySignatureStarter(
        "import sys\n\ndef solve(stdin_text):\n    return ''\n\nprint(solve(sys.stdin.read()))\n",
      ),
    ).toBe(false);
  });

  it("does not flag code without a solve function", () => {
    expect(isLegacySignatureStarter("print(1)\n")).toBe(false);
  });
});
