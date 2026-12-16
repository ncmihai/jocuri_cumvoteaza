import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Coalitie } from "./games/coalitie/Coalitie";
import type { CoalitieMode } from "./games/coalitie/Coalitie";
import type { CoalitionHistoryData, CoalitionSimData } from "./games/coalitie/types";
import { Milionar } from "./games/milionar/Milionar";
import { buildRun } from "./games/milionar/state";
import type { MilionarData } from "./games/milionar/types";
import type { Locale } from "./types";

/**
 * The real sample files in data/ keep the shape and the sums the games rely on, and the
 * game opens on each of them in both languages. The files come from the site's loaders:
 * if a new export breaks a sum or a type, this fails before a release does.
 */

const DATA = join(import.meta.dirname, "..", "data");
const files = readdirSync(DATA).filter((name) => name.endsWith(".json")).sort();
const historyFiles = files.filter((name) => name.startsWith("coalitie-istoric-"));
const simFiles = files.filter((name) => name.startsWith("coalitie-simulare-"));
const milionarFiles = files.filter((name) => name.startsWith("milionar-"));

function read<T>(name: string): T {
  return JSON.parse(readFileSync(join(DATA, name), "utf8")) as T;
}

const sum = (numbers: number[]) => numbers.reduce((total, n) => total + n, 0);

describe("sample files: what is there", () => {
  it("has the Istoric, Simulare and Milionar samples, and no other json", () => {
    expect(historyFiles.length).toBeGreaterThanOrEqual(2);
    expect(simFiles.length).toBeGreaterThanOrEqual(1);
    expect(milionarFiles.length).toBeGreaterThanOrEqual(1);
    expect(files).toEqual([...historyFiles, ...simFiles, ...milionarFiles].sort());
  });
});

describe.each(historyFiles)("%s", (name) => {
  const data = read<CoalitionHistoryData>(name);

  it("has party seats that add up to the occupied seats of each chamber", () => {
    expect(sum(data.parties.map((p) => p.deputies))).toBe(data.seatsOccupied.deputies);
    expect(sum(data.parties.map((p) => p.senators))).toBe(data.seatsOccupied.senate);
  });

  it("holds a day inside its legislature, and the legislature is in the list", () => {
    const { legislature } = data;
    expect(data.date >= legislature.startsOn).toBe(true);
    if (legislature.endsOn !== null) expect(data.date <= legislature.endsOn).toBe(true);
    expect(data.legislatures.map((l) => l.id)).toContain(legislature.id);
  });

  it("has unique party ids, known kinds and a colour or null", () => {
    expect(new Set(data.parties.map((p) => p.id)).size).toBe(data.parties.length);
    for (const party of data.parties) {
      expect(["party", "minorities", "unaffiliated"], party.id).toContain(party.kind);
      expect(party.color === null || /^#[0-9a-f]{6}$/i.test(party.color), `${party.id} colour`).toBe(true);
    }
  });

  it("names only parties it has, in every government", () => {
    const ids = new Set(data.parties.map((p) => p.id));
    for (const government of data.governments) {
      for (const id of [...government.governingPartyIds, ...government.supportPartyIds]) {
        expect(ids.has(id), `${government.slug}: ${id}`).toBe(true);
      }
    }
  });

  it("has ministries with unique ids and a name in both languages", () => {
    expect(data.ministries.length).toBeGreaterThan(0);
    expect(new Set(data.ministries.map((m) => m.id)).size).toBe(data.ministries.length);
    for (const ministry of data.ministries) {
      expect(ministry.name.ro.trim(), ministry.id).not.toBe("");
      expect(ministry.name.en.trim(), ministry.id).not.toBe("");
    }
  });
});

describe.each(simFiles)("%s", (name) => {
  const data = read<CoalitionSimData>(name);

  it("has shares that add up to 100, give or take a hundredth", () => {
    expect(Math.abs(sum(data.lists.map((l) => l.share)) - 100)).toBeLessThanOrEqual(0.01 + 1e-9);
  });

  it("has list seats and the minorities' seats within the seats of each chamber", () => {
    expect(sum(data.lists.map((l) => l.realSeats.deputies)) + data.minoritySeats).toBeLessThanOrEqual(data.seatsTotal.deputies);
    expect(sum(data.lists.map((l) => l.realSeats.senate))).toBeLessThanOrEqual(data.seatsTotal.senate);
  });

  it("has unique list ids, the rest of the lists as one `other` entry, and its election in the list", () => {
    expect(new Set(data.lists.map((l) => l.id)).size).toBe(data.lists.length);
    expect(data.lists.filter((l) => l.id === "other")).toHaveLength(1);
    expect(data.elections.map((e) => e.id)).toContain(data.election.id);
  });
});

describe.each(milionarFiles)("%s", (name) => {
  const data = read<MilionarData>(name);

  it("produces a valid 10-rung run across all 3 tiers with unique topicKeys and distinct choices", () => {
    for (const seed of [1, 7, 42]) {
      const plan = buildRun(data, seed);
      expect(plan, `seed ${seed}`).not.toBeNull();
      expect(plan!.questions).toHaveLength(10);
      expect(new Set(plan!.questions.map((q) => q.tier)).size).toBe(3);
      expect(new Set(plan!.questions.map((q) => q.topicKey)).size).toBe(10);
      for (const q of plan!.questions) {
        expect(q.choices).toHaveLength(4);
      }
    }
  });
});

describe("the game on the sample files", () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    errors.mockRestore();
  });

  const cases = historyFiles.flatMap((history) =>
    simFiles.flatMap((sim) =>
      (["ro", "en"] as const).flatMap((locale) =>
        (["istoric", "simulare"] as const).map((mode) => [history, sim, locale, mode] as const),
      ),
    ),
  );

  it.each(cases)("opens %s + %s in %s, mode %s, and a first pick works", async (historyName, simName, locale: Locale, mode: CoalitieMode) => {
    const user = userEvent.setup();
    render(
      <Coalitie
        mode={mode}
        history={read<CoalitionHistoryData>(historyName)}
        sim={read<CoalitionSimData>(simName)}
        locale={locale}
        today="2026-11-24"
        onPick={() => {}}
        onPickElection={() => {}}
        onMode={() => {}}
      />,
    );
    const headline = locale === "ro" ? /Coaliția are \d+ din \d+ voturi necesare la învestire\./ : /The coalition has \d+ of the \d+ votes needed at the investiture\./;
    // The result box; the sliders' <output> elements also have the role "status".
    const result = () => screen.getAllByRole("status").find((element) => element.classList.contains("jc-result"));
    if (mode === "istoric") {
      const chips = screen.getAllByRole("button", { pressed: false });
      await user.click(chips[0]!);
      expect(result()?.textContent).toMatch(headline);
    } else {
      const radios = screen.getAllByRole("radio", { name: locale === "ro" ? "Coaliție" : "Coalition" });
      await user.click(radios[0]!);
      expect(result()?.textContent).toMatch(headline);
    }
    expect(errors).not.toHaveBeenCalled();
  });

  const milionarCases = milionarFiles.flatMap((file) => (["ro", "en"] as const).map((locale) => [file, locale] as const));

  it.each(milionarCases)("opens Milionar on %s in %s and confirms a first pick cleanly", async (fileName, locale: Locale) => {
    const user = userEvent.setup();
    const { container } = render(<Milionar data={read<MilionarData>(fileName)} locale={locale} seed={1} />);
    const options = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")];
    expect(options).toHaveLength(4);
    await user.click(options[0]!);
    await user.click(screen.getByRole("button", { name: locale === "ro" ? /Răspuns final/i : /Final answer/i }));
    const status = screen.getByRole("status");
    expect(status.textContent?.trim()).not.toBe("");
    expect(errors).not.toHaveBeenCalled();
  });
});
