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

  it("never grades a coalition, a party or the player", () => {
    // Games compute; they do not say good or bad, and they give no score or stars.
    const grading = /\b(bun[ăa]?|r[ăa]u|rea|bravo|scor|puncte|stele|score|stars?|points|good|bad|well done|wrong|correct)\b/i;
    for (const [key, text] of entries) {
      expect(text.ro, `${key} ro`).not.toMatch(grading);
      expect(text.en, `${key} en`).not.toMatch(grading);
    }
  });

  it("fills placeholders and leaves unknown ones as written", () => {
    expect(fill("{a} din {b}, {c}", { a: 1, b: "x" })).toBe("1 din x, {c}");
    expect(fill(T.headline.ro, { n: 250, needed: 233 })).toBe(
      "Coaliția are 250 din 233 voturi necesare la învestire.",
    );
  });
});
