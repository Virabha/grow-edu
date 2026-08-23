import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const SOURCE_ROOT = join(__dirname, "..");

const MODEL_TOUCHING_MARKERS = [
  "MODEL_PROVIDER",
  "AiService",
  "AiBatchService",
  "completeStructured",
  "completeText",
];

function sourceFiles(directory: string): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules") continue;
      found.push(...sourceFiles(full));
      continue;
    }
    if (!entry.endsWith(".ts")) continue;
    if (entry.endsWith(".spec.ts")) continue;
    found.push(full);
  }
  return found;
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

function extractCallBodies(source: string, fnName: string): string[] {
  const bodies: string[] = [];
  let markerIdx = source.indexOf(fnName);
  while (markerIdx !== -1) {
    let i = markerIdx + fnName.length;
    if (i < source.length && source[i] === "<") {
      let depth = 0;
      while (i < source.length) {
        if (source[i] === "<") depth += 1;
        else if (source[i] === ">") {
          depth -= 1;
          if (depth === 0) {
            i += 1;
            break;
          }
        }
        i += 1;
      }
    }
    if (i >= source.length || source[i] !== "(") {
      markerIdx = source.indexOf(fnName, markerIdx + fnName.length);
      continue;
    }
    let depth = 0;
    let closeIdx = i;
    for (let j = i; j < source.length; j += 1) {
      if (source[j] === "(") depth += 1;
      else if (source[j] === ")") {
        depth -= 1;
        if (depth === 0) {
          closeIdx = j;
          break;
        }
      }
    }
    bodies.push(source.slice(i + 1, closeIdx));
    markerIdx = source.indexOf(fnName, i + 1);
  }
  return bodies;
}

function countTopLevelCommas(body: string): number {
  let count = 0;
  let depth = 0;
  for (const ch of body) {
    if (ch === "(" || ch === "[" || ch === "{") depth += 1;
    else if (ch === ")" || ch === "]" || ch === "}") depth -= 1;
    else if (ch === "," && depth === 0) count += 1;
  }
  return count;
}

describe("parsed shapes (ticket 05)", () => {
  const files = sourceFiles(SOURCE_ROOT).map((filePath) => ({
    path: filePath.slice(SOURCE_ROOT.length + 1).replace(/\\/g, "/"),
    source: stripComments(readFileSync(filePath, "utf8")),
  }));

  const modelTouching = files.filter((file) =>
    MODEL_TOUCHING_MARKERS.some((marker) => file.source.includes(marker)),
  );

  const callSiteFiles = files.filter(
    (f) =>
      f.source.includes("completeStructured") &&
      f.path !== "ai/ai.service.ts",
  );

  it("finds model-touching modules and completeStructured call sites to police", () => {
    expect(modelTouching.length).toBeGreaterThan(0);
    expect(callSiteFiles.length).toBeGreaterThan(0);
  });

  it("every completeStructured call site passes a shape argument", () => {
    const offenders: string[] = [];

    for (const file of callSiteFiles) {
      const bodies = extractCallBodies(file.source, "completeStructured");
      for (const body of bodies) {
        if (countTopLevelCommas(body) < 1) {
          offenders.push(file.path);
        }
      }
    }

    expect(offenders).toEqual([]);
  });

  it("no model-touching module applies a regex to a model response text field", () => {
    const REGEX_ON_TEXT = [
      /\.text\.match\s*\(/,
      /\.text\.exec\s*\(/,
      /\.text\.search\s*\(/,
      /\.text\.matchAll\s*\(/,
    ];

    const offenders = modelTouching
      .filter((file) => REGEX_ON_TEXT.some((pattern) => pattern.test(file.source)))
      .map((f) => f.path);

    expect(offenders).toEqual([]);
  });

  it("no model-touching module constructs a RegExp to parse a completion", () => {
    const offenders = modelTouching
      .filter((file) => /new RegExp\s*\(/.test(file.source))
      .map((f) => f.path);

    expect(offenders).toEqual([]);
  });
});
