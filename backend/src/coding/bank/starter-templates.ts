const TEMPLATES: Record<string, string> = {
  python: `import sys


def solve(stdin_text: str) -> str:
    return ""


sys.stdout.write(solve(sys.stdin.read()))
`,

  javascript: `const { readFileSync } = require("node:fs");

function solve(stdinText) {
  return "";
}

process.stdout.write(solve(readFileSync(0, "utf8")));
`,

  typescript: `import { readFileSync } from "node:fs";

function solve(stdinText: string): string {
  return "";
}

process.stdout.write(solve(readFileSync(0, "utf8")));
`,

  java: `import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class Main {
    static String solve(String stdinText) {
        return "";
    }

    public static void main(String[] args) throws IOException {
        String stdinText =
            new String(System.in.readAllBytes(), StandardCharsets.UTF_8);
        System.out.print(solve(stdinText));
    }
}
`,

  kotlin: `fun solve(stdinText: String): String {
    return ""
}

fun main() {
    val stdinText = generateSequence(::readLine).joinToString("\\n")
    print(solve(stdinText))
}
`,

  scala: `object Main {
  def solve(stdinText: String): String = ""

  def main(args: Array[String]): Unit = {
    val stdinText = scala.io.Source.stdin.mkString
    print(solve(stdinText))
  }
}
`,

  cpp: `#include <iostream>
#include <sstream>
#include <string>

std::string solve(const std::string &stdin_text) {
    return "";
}

int main() {
    std::ios::sync_with_stdio(false);
    std::ostringstream buffer;
    buffer << std::cin.rdbuf();
    std::cout << solve(buffer.str());
    return 0;
}
`,

  c: `#include <stdio.h>
#include <stdlib.h>

static char *read_all_stdin(void) {
    size_t capacity = 65536;
    size_t length = 0;
    char *buffer = malloc(capacity);
    if (buffer == NULL) {
        return NULL;
    }
    int next;
    while ((next = getchar()) != EOF) {
        if (length + 2 > capacity) {
            capacity *= 2;
            char *grown = realloc(buffer, capacity);
            if (grown == NULL) {
                free(buffer);
                return NULL;
            }
            buffer = grown;
        }
        buffer[length++] = (char)next;
    }
    buffer[length] = '\\0';
    return buffer;
}

static void solve(const char *stdin_text) {
}

int main(void) {
    char *stdin_text = read_all_stdin();
    if (stdin_text == NULL) {
        return 1;
    }
    solve(stdin_text);
    free(stdin_text);
    return 0;
}
`,

  csharp: `using System;

public class Program
{
    static string Solve(string stdinText)
    {
        return "";
    }

    public static void Main()
    {
        string stdinText = Console.In.ReadToEnd();
        Console.Write(Solve(stdinText));
    }
}
`,

  go: `package main

import (
	"bufio"
	"io"
	"os"
)

func solve(stdinText string) string {
	return ""
}

func main() {
	data, err := io.ReadAll(os.Stdin)
	if err != nil {
		os.Exit(1)
	}
	writer := bufio.NewWriter(os.Stdout)
	defer writer.Flush()
	writer.WriteString(solve(string(data)))
}
`,

  rust: `use std::io::{self, Read, Write};

fn solve(stdin_text: &str) -> String {
    String::new()
}

fn main() {
    let mut stdin_text = String::new();
    io::stdin().read_to_string(&mut stdin_text).unwrap();
    let answer = solve(&stdin_text);
    io::stdout().write_all(answer.as_bytes()).unwrap();
}
`,

  swift: `import Foundation

func solve(_ stdinText: String) -> String {
    return ""
}

let stdinData = FileHandle.standardInput.readDataToEndOfFile()
let stdinText = String(data: stdinData, encoding: .utf8) ?? ""
print(solve(stdinText), terminator: "")
`,

  ruby: `def solve(stdin_text)
  ""
end

print solve($stdin.read)
`,

  php: `<?php

function solve(string $stdinText): string {
    return "";
}

echo solve(file_get_contents("php://stdin"));
`,

  r: `solve <- function(stdin_text) {
  ""
}

stdin_text <- paste(readLines(file("stdin")), collapse = "\\n")
cat(solve(stdin_text))
`,

  bash: `solve() {
  local stdin_text="$1"
  printf ''
}

solve "$(cat)"
`,
};

export function starterTemplateFor(language: string): string {
  return TEMPLATES[language.toLowerCase()] ?? "";
}

export function hasStarterTemplate(language: string): boolean {
  return Object.prototype.hasOwnProperty.call(
    TEMPLATES,
    language.toLowerCase(),
  );
}

const LEGACY_SIGNATURE = /\bsolve\s*\(/;
const STDIN_MARKERS = [
  "stdin",
  "readfilesync(0",
  "readalllines",
  "readallbytes",
  "readtoend",
  "console.in",
  "cin",
  "getchar",
  "readline",
  "$stdin",
  "file_get_contents",
  "io::readall",
  "source.stdin",
  "readdatatoendoffile",
  "$(cat)",
];

export function isLegacySignatureStarter(sourceCode: string): boolean {
  if (!LEGACY_SIGNATURE.test(sourceCode)) return false;
  const lowered = sourceCode.toLowerCase();
  return !STDIN_MARKERS.some((marker) => lowered.includes(marker));
}

export function learnerStarterFor(
  language: string,
  configured: string,
): string {
  if (configured.trim().length === 0) return starterTemplateFor(language);
  if (isLegacySignatureStarter(configured)) return starterTemplateFor(language);
  return configured;
}
