import {
  hasStarterTemplate,
  isLegacySignatureStarter,
  learnerStarterFor,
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

describe("learnerStarterFor", () => {
  it("serves the stdin skeleton when nothing is configured", () => {
    expect(learnerStarterFor("python", "")).toBe(starterTemplateFor("python"));
    expect(learnerStarterFor("python", "   \n ")).toBe(
      starterTemplateFor("python"),
    );
  });

  it("overrides a legacy signature-only starter with the stdin skeleton", () => {
    expect(
      learnerStarterFor("python", "class Solution:\n    def solve(self, a):\n        pass\n"),
    ).toBe(starterTemplateFor("python"));
  });

  it("keeps a configured starter that reads stdin", () => {
    const configured = "import sys\n\nprint(sys.stdin.read())\n";
    expect(learnerStarterFor("python", configured)).toBe(configured);
  });

  it("keeps a configured starter that has no solve signature at all", () => {
    const configured = "# print the answer here\n";
    expect(learnerStarterFor("python", configured)).toBe(configured);
  });

  it("what it serves is never itself a legacy starter", () => {
    const served = learnerStarterFor(
      "javascript",
      "function solve(a, b) {\n  return 0;\n}\n",
    );
    expect(isLegacySignatureStarter(served)).toBe(false);
  });
});
