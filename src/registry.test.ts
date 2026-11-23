import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GAMES } from "./registry";

const pkg = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "package.json"), "utf8"),
) as { version: string };

function parseSemver(v: string): [number, number, number] {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) throw new Error(`not a semver: ${v}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function isNotLater(a: string, b: string): boolean {
  const [a1, a2, a3] = parseSemver(a);
  const [b1, b2, b3] = parseSemver(b);
  if (a1 !== b1) return a1 < b1;
  if (a2 !== b2) return a2 < b2;
  return a3 <= b3;
}

describe("GAMES registry", () => {
  it("lists at least one game", () => {
    expect(GAMES.length).toBeGreaterThan(0);
  });

  it("has unique slugs of lowercase letters, digits and hyphens", () => {
    const slugs = GAMES.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("has a non-empty ro and en title and blurb for every game", () => {
    for (const g of GAMES) {
      for (const text of [g.title, g.blurb]) {
        expect(text.ro.trim()).not.toBe("");
        expect(text.en.trim()).not.toBe("");
      }
    }
  });

  it("has a positive duration and a known style", () => {
    for (const g of GAMES) {
      expect(g.minutes).toBeGreaterThan(0);
      expect(["board", "noir"]).toContain(g.style);
    }
  });

  it("has a since version equal to or earlier than the package version", () => {
    for (const g of GAMES) {
      expect(isNotLater(g.since, pkg.version)).toBe(true);
    }
  });
});
