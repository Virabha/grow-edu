const BASE = (process.env.EXECUTOR_URL ?? "").replace(/\/$/, "");
const TOKEN = process.env.EXECUTOR_TOKEN ?? "";

if (!BASE || !TOKEN) {
  console.error("Set EXECUTOR_URL and EXECUTOR_TOKEN");
  process.exit(1);
}

const CASES = [
  {
    name: "python echoes stdin",
    language: "python",
    sourceCode: "print(input())",
    cases: [{ ordinal: 1, input: "hello", expectedOutput: "hello" }],
    expect: "OK",
  },
  {
    name: "javascript sums two numbers",
    language: "javascript",
    sourceCode:
      'const [a,b]=require("fs").readFileSync(0,"utf8").trim().split(/\\s+/).map(Number);console.log(a+b);',
    cases: [{ ordinal: 1, input: "2 3", expectedOutput: "5" }],
    expect: "OK",
  },
  {
    name: "typescript compiles and runs",
    language: "typescript",
    sourceCode:
      'const n: number = Number(require("fs").readFileSync(0,"utf8").trim());console.log(n*2);',
    cases: [{ ordinal: 1, input: "21", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "java compiles and runs",
    language: "java",
    sourceCode:
      "import java.util.*;public class Main{public static void main(String[] a){Scanner s=new Scanner(System.in);System.out.print(s.nextInt()+1);}}",
    cases: [{ ordinal: 1, input: "41", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "c++ compiles and runs",
    language: "cpp",
    sourceCode:
      "#include <iostream>\nint main(){int a,b;std::cin>>a>>b;std::cout<<a*b;return 0;}",
    cases: [{ ordinal: 1, input: "6 7", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "c compiles and runs",
    language: "c",
    sourceCode:
      '#include <stdio.h>\nint main(){int a;scanf("%d",&a);printf("%d",a*3);return 0;}',
    cases: [{ ordinal: 1, input: "14", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "go compiles and runs",
    language: "go",
    sourceCode:
      'package main\nimport "fmt"\nfunc main(){var a int;fmt.Scan(&a);fmt.Print(a-8)}',
    cases: [{ ordinal: 1, input: "50", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "ruby runs",
    language: "ruby",
    sourceCode: "print gets.to_i + 2",
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "php runs",
    language: "php",
    sourceCode: '<?php echo intval(trim(fgets(STDIN))) + 2;',
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "bash runs",
    language: "bash",
    sourceCode: "read n; echo $((n+2))",
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "rust compiles and runs",
    language: "rust",
    sourceCode:
      'use std::io::*;\nfn main(){let mut s=String::new();stdin().read_line(&mut s).unwrap();let n:i32=s.trim().parse().unwrap();print!("{}",n+2);}',
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "c# compiles and runs",
    language: "csharp",
    sourceCode:
      "using System;class Program{static void Main(){int n=int.Parse(Console.ReadLine());Console.Write(n+2);}}",
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "r runs",
    language: "r",
    sourceCode: 'n <- as.integer(readLines("stdin", n=1))\ncat(n + 2)',
    cases: [{ ordinal: 1, input: "40", expectedOutput: "42" }],
    expect: "OK",
  },
  {
    name: "wrong output is caught",
    language: "python",
    sourceCode: "print(999)",
    cases: [{ ordinal: 1, input: "1", expectedOutput: "1" }],
    expect: "WRONG_OUTPUT",
  },
  {
    name: "infinite loop hits the time limit",
    language: "python",
    sourceCode: "while True: pass",
    cases: [{ ordinal: 1, input: "", expectedOutput: "" }],
    expect: "TIMEOUT",
    timeLimitMs: 2000,
  },
  {
    name: "a crash is a runtime fault, not a wrong answer",
    language: "python",
    sourceCode: "raise SystemExit(1)",
    cases: [{ ordinal: 1, input: "", expectedOutput: "" }],
    expect: "RUNTIME_FAULT",
  },
  {
    name: "a syntax error is a compile failure",
    language: "cpp",
    sourceCode: "int main(){ this is not c++ }",
    cases: [{ ordinal: 1, input: "", expectedOutput: "" }],
    expect: "COMPILE_FAILURE",
  },
  {
    name: "runaway memory is caught",
    language: "python",
    sourceCode: "x=[]\nwhile True: x.append('a'*1000000)",
    cases: [{ ordinal: 1, input: "", expectedOutput: "" }],
    expect: ["OUT_OF_MEMORY", "RUNTIME_FAULT", "TIMEOUT"],
    memoryLimitMb: 128,
    timeLimitMs: 5000,
  },
  {
    name: "multiple cases each get judged",
    language: "python",
    sourceCode: "print(int(input())*2)",
    cases: [
      { ordinal: 1, input: "1", expectedOutput: "2" },
      { ordinal: 2, input: "2", expectedOutput: "4" },
      { ordinal: 3, input: "3", expectedOutput: "7" },
    ],
    expectPerCase: ["OK", "OK", "WRONG_OUTPUT"],
  },
];

async function post(payload) {
  const response = await fetch(`${BASE}/executions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(payload),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

let failures = 0;

const health = await fetch(`${BASE}/health`).then((r) => r.json());
console.log(`health: ${JSON.stringify(health)}\n`);

const unauth = await fetch(`${BASE}/executions`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: "{}",
});
if (unauth.status === 401) {
  console.log("  PASS  rejects an unauthenticated request");
} else {
  console.log(`  FAIL  unauthenticated request returned ${unauth.status}`);
  failures += 1;
}

for (const spec of CASES) {
  try {
    const result = await post({
      language: spec.language,
      sourceCode: spec.sourceCode,
      timeLimitMs: spec.timeLimitMs ?? 5000,
      memoryLimitMb: spec.memoryLimitMb ?? 256,
      cases: spec.cases,
    });

    const outcomes = result.cases.map((c) => c.outcome);

    if (spec.expectPerCase) {
      const ok =
        JSON.stringify(outcomes) === JSON.stringify(spec.expectPerCase);
      console.log(
        `  ${ok ? "PASS" : "FAIL"}  ${spec.name}${ok ? "" : ` → ${outcomes.join(",")}`}`,
      );
      if (!ok) failures += 1;
      continue;
    }

    const allowed = Array.isArray(spec.expect) ? spec.expect : [spec.expect];
    const ok = outcomes.every((o) => allowed.includes(o));
    const detail = ok
      ? `${result.cases[0].runtimeMs}ms ${result.cases[0].memoryKb}kb`
      : `got ${outcomes.join(",")} — ${(result.cases[0].message || "").slice(0, 120)}`;
    console.log(`  ${ok ? "PASS" : "FAIL"}  ${spec.name}  (${detail})`);
    if (!ok) failures += 1;
  } catch (error) {
    console.log(`  FAIL  ${spec.name} → ${error.message}`);
    failures += 1;
  }
}

const BURST = Number(process.env.BURST ?? 40);
if (BURST > 0) {
  console.log(`\nBursting ${BURST} concurrent submissions...`);
  const startedAt = Date.now();

  const results = await Promise.allSettled(
    Array.from({ length: BURST }, (_, i) =>
      post({
        language: "python",
        sourceCode: "n=int(input())\nprint(n*n)",
        timeLimitMs: 5000,
        memoryLimitMb: 256,
        cases: [{ ordinal: 1, input: String(i), expectedOutput: String(i * i) }],
      }),
    ),
  );

  const ok = results.filter(
    (r) => r.status === "fulfilled" && r.value.cases[0].outcome === "OK",
  ).length;
  const busy = results.filter(
    (r) => r.status === "rejected" && /^429/.test(r.reason.message),
  ).length;
  const broken = results.filter(
    (r) => r.status === "rejected" && !/^429/.test(r.reason.message),
  ).length;
  const wrong = results.filter(
    (r) => r.status === "fulfilled" && r.value.cases[0].outcome !== "OK",
  ).length;

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  console.log(
    `  ${ok} accepted, ${busy} shed with 429, ${wrong} wrong verdict, ${broken} hard errors in ${elapsed}s`,
  );

  if (broken > 0) {
    console.log("  FAIL  a burst produced hard errors");
    failures += 1;
  } else if (wrong > 0) {
    console.log("  FAIL  a burst produced wrong verdicts");
    failures += 1;
  } else {
    console.log("  PASS  a burst is absorbed without wrong answers or errors");
  }

  const after = await fetch(`${BASE}/health`).then((r) => r.json());
  console.log(`  health after burst: ${JSON.stringify(after)}`);
  if (after.running === 0 && after.queued === 0) {
    console.log("  PASS  the executor drains back to idle");
  } else {
    console.log("  FAIL  the executor did not drain back to idle");
    failures += 1;
  }
}

console.log(
  failures === 0
    ? "\nAll executor smoke checks passed."
    : `\n${failures} check(s) failed.`,
);
process.exit(failures === 0 ? 0 : 1);
