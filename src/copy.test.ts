import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = import.meta.dirname + "/";
const ROOT = join(import.meta.dirname, "..") + "/";

/** The four cedilla letters (s and t, lower and upper case), written as escapes: this file must not contain what it forbids. */
const CEDILLA = /[\u015f\u0163\u015e\u0162]/;

function sourceFiles(dir: string, pattern: RegExp = /\.tsx?$/): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full, pattern);
    return pattern.test(entry.name) ? [full] : [];
  });
}

/** Every file of the playground folder that holds text a visitor can read (its build output and installs are not ours). */
function playgroundFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return ["dist", "node_modules"].includes(entry.name) ? [] : playgroundFiles(full);
    return /\.(tsx?|html|css|md|json)$/.test(entry.name) ? [full] : [];
  });
}

/** The Markdown files a contributor reads (the root ones and each game's README), the sample files with their sources, and the playground. */
const docFiles = [
  ...["README.md", "CONTRIBUTING.md", "CHANGELOG.md", "data/SOURCES.md"].map((name) => join(ROOT, name)),
  ...sourceFiles(join(SRC, "games"), /^README\.md$/),
  ...readdirSync(join(ROOT, "data"))
    .filter((name) => name.endsWith(".json"))
    .map((name) => join(ROOT, "data", name)),
  ...playgroundFiles(join(ROOT, "playground")),
];

describe("copy", () => {
  const files = sourceFiles(SRC);

  it("finds source files to check", () => {
    expect(files.length).toBeGreaterThan(0);
  });

  it.each(files.map((f) => [f.slice(SRC.length), f]))(
    "%s uses the comma below (ș ț), never the cedilla",
    (_name, file) => {
      const text = readFileSync(file as string, "utf8");
      expect(text).not.toMatch(CEDILLA);
    },
  );

  it("finds the docs, the samples and the playground to check", () => {
    const names = docFiles.map((f) => f.slice(ROOT.length));
    for (const name of [
      "README.md",
      "CONTRIBUTING.md",
      "data/SOURCES.md",
      "src/games/coalitie/README.md",
      "playground/index.html",
      "playground/main.tsx",
    ]) {
      expect(names, name).toContain(name);
    }
  });

  it.each(docFiles.map((f) => [f.slice(ROOT.length), f]))(
    "%s uses the comma below (ș ț), never the cedilla",
    (_name, file) => {
      const text = readFileSync(file as string, "utf8");
      expect(text).not.toMatch(CEDILLA);
    },
  );
});
