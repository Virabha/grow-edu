export function normaliseOutput(value: string): string {
  return value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/, ""))
    .join("\n")
    .replace(/\n+$/, "");
}

export function outputMatches(actual: string, expected: string): boolean {
  return normaliseOutput(actual) === normaliseOutput(expected);
}
