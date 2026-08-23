export interface Judge0Language {
  key: string;
  label: string;
  judge0Id: number;
  monacoId: string;
  extension: string;
}

export const JUDGE0_LANGUAGES: readonly Judge0Language[] = [
  { key: "python", label: "Python 3", judge0Id: 92, monacoId: "python", extension: "py" },
  { key: "javascript", label: "JavaScript", judge0Id: 93, monacoId: "javascript", extension: "js" },
  { key: "typescript", label: "TypeScript", judge0Id: 94, monacoId: "typescript", extension: "ts" },
  { key: "java", label: "Java", judge0Id: 91, monacoId: "java", extension: "java" },
  { key: "cpp", label: "C++", judge0Id: 54, monacoId: "cpp", extension: "cpp" },
  { key: "c", label: "C", judge0Id: 50, monacoId: "c", extension: "c" },
  { key: "csharp", label: "C#", judge0Id: 51, monacoId: "csharp", extension: "cs" },
  { key: "go", label: "Go", judge0Id: 95, monacoId: "go", extension: "go" },
  { key: "ruby", label: "Ruby", judge0Id: 72, monacoId: "ruby", extension: "rb" },
  { key: "rust", label: "Rust", judge0Id: 73, monacoId: "rust", extension: "rs" },
  { key: "kotlin", label: "Kotlin", judge0Id: 78, monacoId: "kotlin", extension: "kt" },
  { key: "swift", label: "Swift", judge0Id: 83, monacoId: "swift", extension: "swift" },
  { key: "php", label: "PHP", judge0Id: 68, monacoId: "php", extension: "php" },
  { key: "scala", label: "Scala", judge0Id: 81, monacoId: "scala", extension: "scala" },
  { key: "r", label: "R", judge0Id: 80, monacoId: "r", extension: "r" },
  { key: "sql", label: "SQL (SQLite)", judge0Id: 82, monacoId: "sql", extension: "sql" },
  { key: "bash", label: "Bash", judge0Id: 46, monacoId: "shell", extension: "sh" },
];

const BY_KEY = new Map(JUDGE0_LANGUAGES.map((entry) => [entry.key, entry]));

export function judge0LanguageFor(key: string): Judge0Language | undefined {
  return BY_KEY.get(key);
}

export const BROWSER_LANGUAGES: readonly string[] = ["html", "css", "react"];

export function runsInBrowser(key: string): boolean {
  return BROWSER_LANGUAGES.includes(key);
}
