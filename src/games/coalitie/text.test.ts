import { describe, expect, it } from "vitest";
import { fill, T } from "./text";

/**
 * Words that grade a coalition, a party or the player. Stems: each one starts a word
 * and may end in any letters (win -> winner, fail -> failed, câștig -> câștigat).
 * The short forms below are whole words only, so "rea" does not catch "reală".
 */
const GRADING = new RegExp(
  [
    String.raw`\b(?:bun[ăa]?|r[ăa]u|rea|bravo|scor|puncte|stele|score|stars?|points|good|bad|well done|wrong|correct)\b`,
    String.raw`\b(?:reu[șs]it|e[șs]ec|victori|gre[șs]it|excelent|perfect|win|fail|success|c[âa][șs]tig|pierz)\w*`,
  ].join("|"),
  "i",
);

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
    for (const [key, text] of entries) {
      expect(text.ro, `${key} ro`).not.toMatch(GRADING);
      expect(text.en, `${key} en`).not.toMatch(GRADING);
    }
  });

  it("bans the grading words as stems, in any case, with or without diacritics", () => {
    for (const word of [
      "Reușit", "reusit", "Eșecul", "esec", "Victorie", "victoria", "Greșit", "gresit", "Excelent",
      "perfect", "Perfectă", "WIN", "winner", "Fail", "failed", "success", "Successful",
      "Câștigat", "castigi", "câștigător", "pierzi", "Pierzând",
      "bun", "bună", "rău", "rea", "bravo", "scor", "puncte", "stele", "score", "stars", "points",
      "good", "bad", "well done", "wrong", "correct",
    ]) {
      expect(`Ai ${word}.`, word).toMatch(GRADING);
    }
    // A stem starts a word; it does not match in the middle of one, and the short forms are whole words.
    for (const word of ["twin", "imperfect", "reală", "buni"]) {
      expect(`Un ${word}.`, word).not.toMatch(GRADING);
    }
  });

  it("keeps the footer of the picture fixed: the address and that it is a simulation", () => {
    expect(T.imageFooter.ro).toBe("cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real");
    expect(T.imageFooter.en).toBe("cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result");
    expect(placeholders(T.imageFooter.ro)).toEqual([]);
  });

  it("fills placeholders and leaves unknown ones as written", () => {
    expect(fill("{a} din {b}, {c}", { a: 1, b: "x" })).toBe("1 din x, {c}");
    expect(fill(T.headline.ro, { n: 250, needed: 233 })).toBe(
      "Coaliția are 250 din 233 voturi necesare la învestire.",
    );
  });
});
