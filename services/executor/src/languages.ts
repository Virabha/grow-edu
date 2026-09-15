export type MemoryStrategy = "ULIMIT_AS" | "RUNTIME_FLAG" | "MEASURE_ONLY";

export interface LanguageSpec {
  key: string;
  label: string;
  sourceFile: string;
  compile?: (memoryMb: number) => string[];
  run: (memoryMb: number) => string[];
  memory: MemoryStrategy;
  processLimit: number;
}

const SPECS: LanguageSpec[] = [
  {
    key: "python",
    label: "Python 3",
    sourceFile: "main.py",
    run: () => ["python3", "-I", "-B", "main.py"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "javascript",
    label: "JavaScript",
    sourceFile: "main.js",
    run: (memoryMb) => [
      "node",
      `--max-old-space-size=${memoryMb}`,
      "--no-warnings",
      "main.js",
    ],
    memory: "RUNTIME_FLAG",
    processLimit: 128,
  },
  {
    key: "typescript",
    label: "TypeScript",
    sourceFile: "main.ts",
    compile: () => [
      "esbuild",
      "main.ts",
      "--platform=node",
      "--target=node20",
      "--log-level=error",
      "--outfile=main.js",
    ],
    run: (memoryMb) => [
      "node",
      `--max-old-space-size=${memoryMb}`,
      "--no-warnings",
      "main.js",
    ],
    memory: "RUNTIME_FLAG",
    processLimit: 128,
  },
  {
    key: "java",
    label: "Java",
    sourceFile: "Main.java",
    compile: () => ["javac", "-encoding", "UTF-8", "-d", ".", "Main.java"],
    run: (memoryMb) => [
      "java",
      `-Xmx${memoryMb}m`,
      "-Xss64m",
      "-XX:+UseSerialGC",
      "-XX:TieredStopAtLevel=1",
      "Main",
    ],
    memory: "RUNTIME_FLAG",
    processLimit: 256,
  },
  {
    key: "cpp",
    label: "C++",
    sourceFile: "main.cpp",
    compile: () => ["g++", "-O2", "-std=c++17", "-o", "main", "main.cpp"],
    run: () => ["./main"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "c",
    label: "C",
    sourceFile: "main.c",
    compile: () => ["gcc", "-O2", "-std=c11", "-o", "main", "main.c", "-lm"],
    run: () => ["./main"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "go",
    label: "Go",
    sourceFile: "main.go",
    compile: () => ["go", "build", "-o", "main", "main.go"],
    run: () => ["./main"],
    memory: "MEASURE_ONLY",
    processLimit: 256,
  },
  {
    key: "ruby",
    label: "Ruby",
    sourceFile: "main.rb",
    run: () => ["ruby", "--disable-gems", "main.rb"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "php",
    label: "PHP",
    sourceFile: "main.php",
    run: (memoryMb) => ["php", "-d", `memory_limit=${memoryMb}M`, "main.php"],
    memory: "RUNTIME_FLAG",
    processLimit: 64,
  },
  {
    key: "bash",
    label: "Bash",
    sourceFile: "main.sh",
    run: () => ["bash", "main.sh"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "rust",
    label: "Rust",
    sourceFile: "main.rs",
    compile: () => ["rustc", "-O", "--edition", "2021", "-o", "main", "main.rs"],
    run: () => ["./main"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
  {
    key: "csharp",
    label: "C#",
    sourceFile: "Main.cs",
    compile: () => ["mcs", "-optimize+", "-out:main.exe", "Main.cs"],
    run: () => ["mono", "main.exe"],
    memory: "MEASURE_ONLY",
    processLimit: 256,
  },
  {
    key: "r",
    label: "R",
    sourceFile: "main.R",
    run: () => ["Rscript", "--vanilla", "main.R"],
    memory: "ULIMIT_AS",
    processLimit: 64,
  },
];

const BY_KEY = new Map(SPECS.map((spec) => [spec.key, spec]));

export function languageFor(key: string): LanguageSpec | undefined {
  return BY_KEY.get(key.toLowerCase());
}

export function supportedLanguages(): { key: string; label: string }[] {
  return SPECS.map((spec) => ({ key: spec.key, label: spec.label }));
}
