import { describe, expect, it } from "vitest";
import { fill, T } from "./text";

const entries = Object.entries(T) as Array<[string, { ro: string; en: string }]>;

function placeholders(s: string): string[] {
  return [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();
}

describe("text", () => {
  it("has a non-empty ro and en for every key", () => {
    expect(entries.length).toBeGreaterThan(0);
    for (const [key, text] of entries) {
      expect(text.ro.trim(), `${key} ro`).not.toBe("");
      expect(text.en.trim(), `${key} en`).not.toBe("");
    }
  });

  it("uses the same placeholders in both languages", () => {
    for (const [key, text] of entries) {
      expect(placeholders(text.ro), key).toEqual(placeholders(text.en));
    }
  });

  it("keeps the footer of the picture fixed: the address and that it is a simulation", () => {
    expect(T.imageFooter.ro).toBe("cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real");
    expect(T.imageFooter.en).toBe("cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result");
    expect(placeholders(T.imageFooter.ro)).toEqual([]);
  });

  it("says in the approximation note that the Senate uses the same shares", () => {
    expect(T.simApproxNote.ro).toContain("Senatul folosește aceleași procente.");
    expect(T.simApproxNote.en).toContain("The Senate uses the same shares.");
  });

  it("fills placeholders and leaves unknown ones as written", () => {
    expect(fill("{a} din {b}, {c}", { a: 1, b: "x" })).toBe("1 din x, {c}");
    expect(fill(T.headline.ro, { n: 250, needed: 233 })).toBe(
      "Coaliția are 250 din 233 voturi necesare la învestire.",
    );
  });
});
