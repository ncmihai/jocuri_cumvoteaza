import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GAMES } from "./registry";

/**
 * The neutrality line, as a test: no copy of any game grades a coalition, a party or the
 * player. It loads `src/games/<slug>/text.ts` of every game folder and checks every
 * `{ ro, en }` string those files export, plus the titles and blurbs of the registry.
 *
 * Words that grade. Stems: each one starts a word and may end in any letters (win ->
 * winner, fail -> failed, câștig -> câștigat). The short forms are whole words only,
 * so "rea" does not catch "reală".
 */
const GRADING = new RegExp(
  [
    String.raw`\b(?:bun[ăa]?|r[ăa]u|rea|bravo|scor|puncte|stele|score|stars?|points|good|bad|well done|wrong|correct)\b`,
    String.raw`\b(?:reu[șs]it|e[șs]ec|victori|gre[șs]it|excelent|perfect|win|fail|success|c[âa][șs]tig|pierz)\w*`,
  ].join("|"),
  "i",
);

const GAMES_DIR = join(import.meta.dirname, "games");
const slugs = readdirSync(GAMES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

type Copy = { ro: string; en: string };

function isCopy(value: unknown): value is Copy {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Copy).ro === "string" &&
    typeof (value as Copy).en === "string"
  );
}

/** Every `{ ro, en }` pair of a module's exported copy objects (an exported object whose values are all such pairs), keyed "export.key". */
function copyOf(module: Record<string, unknown>): Array<[string, Copy]> {
  const found: Array<[string, Copy]> = [];
  for (const [exportName, value] of Object.entries(module)) {
    if (typeof value !== "object" || value === null) continue;
    const pairs = Object.entries(value);
    if (pairs.length === 0 || !pairs.every(([, pair]) => isCopy(pair))) continue;
    for (const [key, pair] of pairs) found.push([`${exportName}.${key}`, pair as Copy]);
  }
  return found;
}

const loaded = await Promise.all(
  slugs
    .filter((slug) => existsSync(join(GAMES_DIR, slug, "text.ts")))
    .map(async (slug) => [slug, copyOf((await import(/* @vite-ignore */ join(GAMES_DIR, slug, "text.ts"))) as Record<string, unknown>)] as const),
);

describe("grading words", () => {
  it("finds the games to check", () => {
    expect(slugs.length).toBeGreaterThan(0);
  });

  it.each(slugs)("%s has a text.ts that exports its copy as { ro, en } pairs", (slug) => {
    expect(existsSync(join(GAMES_DIR, slug, "text.ts")), `src/games/${slug}/text.ts`).toBe(true);
    expect(loaded.find(([name]) => name === slug)?.[1].length ?? 0, `${slug} copy`).toBeGreaterThan(0);
  });

  it.each(loaded.map(([slug, copy]) => [slug, copy] as const))("%s: no string grades a coalition, a party or the player", (_slug, copy) => {
    for (const [key, text] of copy) {
      expect(text.ro, `${key} ro`).not.toMatch(GRADING);
      expect(text.en, `${key} en`).not.toMatch(GRADING);
    }
  });

  it("checks the title and the blurb of every game in the registry", () => {
    for (const game of GAMES) {
      for (const [name, text] of [["title", game.title], ["blurb", game.blurb]] as const) {
        expect(text.ro, `${game.slug} ${name} ro`).not.toMatch(GRADING);
        expect(text.en, `${game.slug} ${name} en`).not.toMatch(GRADING);
      }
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

  it("sees a grading word in a game's text.ts (the check is not vacuous)", () => {
    const fake = copyOf({ T: { ok: { ro: "Un rezultat.", en: "A result." }, bad: { ro: "Bravo!", en: "Well done!" } }, helper: () => 1 });
    expect(fake.map(([key]) => key)).toEqual(["T.ok", "T.bad"]);
    expect(fake.filter(([, text]) => GRADING.test(text.ro) || GRADING.test(text.en)).map(([key]) => key)).toEqual(["T.bad"]);
  });
});
