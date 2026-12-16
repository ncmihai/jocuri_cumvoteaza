import { describe, expect, it } from "vitest";
import { MONTH_NAMES, T, fill, formatLei } from "./text";

describe("milionar text", () => {
  it("fills named placeholders and leaves unknown keys intact", () => {
    expect(fill("Treapta {step} · {amount}", { step: 4, amount: "10.000 lei" })).toBe("Treapta 4 · 10.000 lei");
    expect(fill("{missing}", {})).toBe("{missing}");
  });

  it("formats virtual lei amounts in ro and en without grading words", () => {
    expect(formatLei(500, "ro")).toBe("500 lei");
    expect(formatLei(1000000, "ro")).toBe("1.000.000 lei");
    expect(formatLei(1000000, "en")).toBe("1,000,000 lei");
  });

  it("exports non-empty ro and en strings for every key and 12 month names", () => {
    expect(MONTH_NAMES).toHaveLength(12);
    for (const [key, pair] of Object.entries(T)) {
      expect(pair.ro.trim(), `${key}.ro`).not.toBe("");
      expect(pair.en.trim(), `${key}.en`).not.toBe("");
    }
  });
});
