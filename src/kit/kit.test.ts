import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { partyColor } from "./color";

const css = readFileSync(import.meta.dirname + "/kit.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

interface Rule {
  selectors: string[];
  body: string;
}

/** Style rules (nested in @media and @supports too) and the at-rule headers of kit.css. */
function parseCss(source: string, out: { rules: Rule[]; atRules: string[] } = { rules: [], atRules: [] }) {
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf("{", i);
    if (open === -1) break;
    let depth = 1;
    let j = open + 1;
    while (j < source.length && depth > 0) {
      if (source[j] === "{") depth++;
      else if (source[j] === "}") depth--;
      j++;
    }
    const prelude = source.slice(i, open).trim();
    const body = source.slice(open + 1, j - 1);
    if (prelude.startsWith("@")) {
      out.atRules.push(prelude);
      if (/^@(media|supports)\b/.test(prelude)) parseCss(body, out);
    } else {
      out.rules.push({ selectors: prelude.split(",").map((s) => s.trim()), body });
    }
    i = j;
  }
  return out;
}

const parsed = parseCss(css);

describe("partyColor", () => {
  it("falls back to the neutral grey when the party has no colour", () => {
    expect(partyColor(null)).toBe("#8e8ca8");
    expect(partyColor(undefined)).toBe("#8e8ca8");
    expect(partyColor("")).toBe("#8e8ca8");
    expect(partyColor("   ")).toBe("#8e8ca8");
  });

  it("keeps a colour that is there", () => {
    expect(partyColor("#d62828")).toBe("#d62828");
    expect(partyColor(" #d62828 ")).toBe("#d62828");
  });
});

describe("kit.css", () => {
  it("has rules to check", () => {
    expect(parsed.rules.length).toBeGreaterThan(5);
  });

  it("uses only @media, @supports and @keyframes with a jc- name", () => {
    for (const header of parsed.atRules) {
      expect(header).toMatch(/^@(media|supports)\b|^@keyframes jc-/);
    }
  });

  it("starts every selector with .jc-root", () => {
    for (const rule of parsed.rules) {
      for (const selector of rule.selectors) expect(selector).toMatch(/^\.jc-root(?![\w-])/);
    }
  });

  it("has no selector without a .jc- class in every compound part", () => {
    for (const rule of parsed.rules) {
      for (const selector of rule.selectors) {
        const compounds = selector.replace(/\s*[>+~]\s*/g, " ").split(/\s+/);
        for (const compound of compounds) expect(compound, selector).toMatch(/\.jc-[a-z]/);
      }
    }
  });

  it("starts every class selector with .jc-", () => {
    for (const rule of parsed.rules) {
      for (const selector of rule.selectors) {
        // Drop attribute selectors, which may hold dots in their values.
        const classes = selector.replace(/\[[^\]]*\]/g, "").match(/\.[A-Za-z_-][\w-]*/g) ?? [];
        expect(classes.length, selector).toBeGreaterThan(0);
        for (const name of classes) expect(name, selector).toMatch(/^\.jc-/);
      }
    }
  });

  it("has no global selector", () => {
    for (const rule of parsed.rules) {
      for (const selector of rule.selectors) {
        expect(selector, selector).not.toMatch(/(^|[\s,>+~])(\*|html|body|:root)(?![\w-])/);
      }
    }
  });

  it("declares and reads only --jc- variables", () => {
    for (const name of css.match(/(?<![\w-])--[\w-]+/g) ?? []) expect(name).toMatch(/^--jc-/);
  });

  it("declares the board variables with the agreed values", () => {
    const vars = Object.fromEntries(
      [...css.matchAll(/(--jc-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2]!.trim()]),
    );
    expect(vars).toMatchObject({
      "--jc-paper": "#f4ecd8",
      "--jc-ink": "#14122b",
      "--jc-line": "3px",
      "--jc-shadow": "6px 6px 0 var(--jc-ink)",
      "--jc-brand": "#4338ca",
      "--jc-pick": "#fde047",
      "--jc-radius": "6px",
      "--jc-noir-bg": "#1a1714",
      "--jc-noir-paper": "#efe6d2",
      "--jc-noir-stamp": "#b91c1c",
    });
  });

  it("sets headings in the display font, uppercase, weight 800", () => {
    const heading = parsed.rules.find((r) => r.selectors.includes(".jc-root .jc-heading"));
    expect(heading?.body).toMatch(/font-family:\s*var\(--jc-font-display,\s*inherit\)/);
    expect(heading?.body).toMatch(/text-transform:\s*uppercase/);
    expect(heading?.body).toMatch(/font-weight:\s*800/);
  });

  it("switches milionar mobile HUD to non-overlapping flow under 780px (Fix #7)", () => {
    const mobileBlock = css.slice(css.indexOf("@media (max-width: 780px)"));
    expect(mobileBlock).toMatch(/\.jc-milionar-hud[\s\S]*?position:\s*relative/);
    expect(mobileBlock).toMatch(/\.jc-milionar-body[\s\S]*?margin-top:\s*0/);
  });

  it("gives revealed exact and missed answer states at least equal specificity to aria-pressed", () => {
    expect(css).toMatch(/\.jc-root\s+\.jc-milionar-ans\.jc-milionar-ans--exact/);
    expect(css).toMatch(/\.jc-root\s+\.jc-milionar-ans\.jc-milionar-ans--missed/);
  });
});

describe("kit modules", () => {
  it("do not share a name apart from case or extension (macOS resolves ./Hemicycle to hemicycle.ts)", () => {
    const names = readdirSync(import.meta.dirname)
      .filter((file) => /\.(ts|tsx)$/.test(file) && !/\.test\.tsx?$/.test(file))
      .map((file) => file.replace(/\.tsx?$/, "").toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  });
});
