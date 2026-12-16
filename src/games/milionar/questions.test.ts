import { describe, expect, it } from "vitest";
import { foldKey, generateQuestionPool, mergeConsecutiveTenures, mulberry32 } from "./questions";
import type { MilionarData, MilionarQuestion } from "./types";

const BASE_DATA: MilionarData = {
  presidents: [
    { id: "p-iliescu-1", name: "Ion Iliescu", slug: "ion-iliescu", interim: false, startsOn: "1990-06-20", endsOn: "1996-11-29", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/ion-iliescu" },
    { id: "p-constantinescu", name: "Emil Constantinescu", slug: "emil-constantinescu", interim: false, startsOn: "1996-11-29", endsOn: "2000-12-20", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/emil-constantinescu" },
    { id: "p-iliescu-2", name: "Ion Iliescu", slug: "ion-iliescu", interim: false, startsOn: "2000-12-20", endsOn: "2004-12-20", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/ion-iliescu" },
    { id: "p-basescu-1", name: "Traian Băsescu", slug: "traian-basescu", interim: false, startsOn: "2004-12-20", endsOn: "2007-04-20", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/traian-basescu" },
    { id: "p-vacaroiu", name: "Nicolae Văcăroiu", slug: "nicolae-vacaroiu", interim: true, startsOn: "2007-04-20", endsOn: "2007-05-23", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/nicolae-vacaroiu" },
    { id: "p-basescu-2", name: "Traian Băsescu", slug: "traian-basescu", interim: false, startsOn: "2007-05-23", endsOn: "2012-07-10", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/traian-basescu" },
    { id: "p-antonescu", name: "Crin Antonescu", slug: "crin-antonescu", interim: true, startsOn: "2012-07-10", endsOn: "2012-08-27", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/crin-antonescu" },
    { id: "p-basescu-3", name: "Traian Băsescu", slug: "traian-basescu", interim: false, startsOn: "2012-08-27", endsOn: "2014-12-21", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/traian-basescu" },
    { id: "p-iohannis", name: "Klaus-Werner Iohannis", slug: "klaus-werner-iohannis", interim: false, startsOn: "2014-12-21", endsOn: "2025-02-12", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/klaus-werner-iohannis" },
    { id: "p-bolojan", name: "Ilie Bolojan", slug: "ilie-bolojan", interim: true, startsOn: "2025-02-12", endsOn: "2025-05-26", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/ilie-bolojan" },
    { id: "p-dan", name: "Nicușor Dan", slug: "nicusor-dan", interim: false, startsOn: "2025-05-26", endsOn: "2026-12-01", current: true, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/nicusor-dan" },
  ],
  governments: [
    { id: "g-nastase", slug: "nastase", name: "Guvernul Adrian Năstase", primeMinister: "Adrian Năstase", acting: false, startsOn: "2000-12-28", endsOn: "2004-12-21", parties: ["PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/nastase" },
    { id: "g-tariceanu", slug: "tariceanu-i-ii", name: "Guvernul Călin Popescu-Tăriceanu I-II", primeMinister: "Călin Popescu-Tăriceanu", acting: false, startsOn: "2004-12-29", endsOn: "2008-12-22", parties: ["PNL", "UDMR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/tariceanu-i-ii" },
    { id: "g-boc", slug: "boc-i-ii", name: "Guvernul Emil Boc I-II", primeMinister: "Emil Boc", acting: false, startsOn: "2008-12-22", endsOn: "2012-02-06", parties: ["PDL", "UDMR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/boc-i-ii" },
    { id: "g-predoiu-act", slug: "predoiu-acting-2012", name: "Guvernul Cătălin Predoiu (interimar)", primeMinister: "Cătălin Predoiu", acting: true, startsOn: "2012-02-06", endsOn: "2012-02-09", parties: [], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/predoiu-acting-2012" },
    { id: "g-ponta-1", slug: "ponta-i", name: "Guvernul Victor Ponta I", primeMinister: "Victor Ponta", acting: false, startsOn: "2012-05-07", endsOn: "2012-12-21", parties: ["PNL", "PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ponta-i" },
    { id: "g-ponta-2", slug: "ponta-ii", name: "Guvernul Victor Ponta II", primeMinister: "Victor Ponta", acting: false, startsOn: "2012-12-21", endsOn: "2014-03-05", parties: ["PNL", "PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ponta-ii" },
    { id: "g-ponta-3", slug: "ponta-iii", name: "Guvernul Victor Ponta III", primeMinister: "Victor Ponta", acting: false, startsOn: "2014-03-05", endsOn: "2014-12-17", parties: ["PSD", "UDMR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ponta-iii" },
    { id: "g-ponta-4", slug: "ponta-iv", name: "Guvernul Victor Ponta IV", primeMinister: "Victor Ponta", acting: false, startsOn: "2014-12-17", endsOn: "2015-11-05", parties: ["PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ponta-iv" },
    { id: "g-ciolos", slug: "ciolos", name: "Guvernul Dacian Cioloș", primeMinister: "Dacian Cioloș", acting: false, startsOn: "2015-11-17", endsOn: "2017-01-04", parties: [], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ciolos" },
    { id: "g-orban", slug: "orban-i-ii", name: "Guvernul Ludovic Orban I-II", primeMinister: "Ludovic Orban", acting: false, startsOn: "2019-11-04", endsOn: "2020-12-07", parties: ["PNL"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/orban-i-ii" },
    { id: "g-citu", slug: "citu", name: "Guvernul Florin Cîțu", primeMinister: "Florin Cîțu", acting: false, startsOn: "2020-12-23", endsOn: "2021-11-25", parties: ["PNL", "UDMR", "USR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/citu" },
    { id: "g-ciuca", slug: "ciuca", name: "Guvernul Nicolae Ciucă", primeMinister: "Nicolae Ciucă", acting: false, startsOn: "2021-11-25", endsOn: "2023-06-15", parties: ["PNL", "PSD", "UDMR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ciuca" },
    { id: "g-ciolacu-1", slug: "ciolacu-i", name: "Guvernul Marcel Ciolacu I", primeMinister: "Marcel Ciolacu", acting: false, startsOn: "2023-06-15", endsOn: "2024-12-23", parties: ["PNL", "PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ciolacu-i" },
    { id: "g-ciolacu-2", slug: "ciolacu-ii", name: "Guvernul Marcel Ciolacu II", primeMinister: "Marcel Ciolacu", acting: false, startsOn: "2024-12-23", endsOn: "2025-05-06", parties: ["PNL", "PSD", "UDMR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ciolacu-ii" },
    { id: "g-bolojan", slug: "bolojan", name: "Guvernul Ilie Bolojan", primeMinister: "Ilie Bolojan", acting: false, startsOn: "2025-06-23", endsOn: "2026-05-05", parties: ["PNL", "PSD", "UDMR", "USR"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/bolojan" },
    { id: "g-sitting", slug: "actual", name: "Guvernul Actual", primeMinister: "Ion Popescu", acting: false, startsOn: "2026-06-01", endsOn: null, parties: ["AUR", "SOS RO"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/actual" },
  ],
  motions: [
    { id: "m-2026", title: "Moțiune de cenzură 2026", votedOn: "2026-05-05", votesFor: 281, governmentId: "g-bolojan", governmentName: "Guvernul Ilie Bolojan", primeMinister: "Ilie Bolojan", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/bolojan" },
  ],
  presidentialElections: [
    { id: "pres-2009-r2", year: 2009, heldOn: "2009-12-06", firstPlace: "Traian Băsescu", firstShare: 50.33, runnerUp: "Mircea Geoană", runnerUpShare: 49.67, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/pres-2009-r2" },
    { id: "pres-2014-r2", year: 2014, heldOn: "2014-11-16", firstPlace: "Klaus-Werner Iohannis", firstShare: 54.43, runnerUp: "Victor Ponta", runnerUpShare: 45.57, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/pres-2014-r2" },
    { id: "pres-2019-r2", year: 2019, heldOn: "2019-11-24", firstPlace: "Klaus-Werner Iohannis", firstShare: 66.09, runnerUp: "Viorica Dăncilă", runnerUpShare: 33.91, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/pres-2019-r2" },
    { id: "pres-2025-r2", year: 2025, heldOn: "2025-05-18", firstPlace: "Nicușor Dan", firstShare: 53.6, runnerUp: "George Simion", runnerUpShare: 46.4, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/pres-2025-r2" },
  ],
  parliamentaryElections: [
    { id: "parl-2016", year: 2016, heldOn: "2016-12-11", topLists: [{ shortName: "PSD", share: 45.48 }, { shortName: "PNL", share: 20.04 }, { shortName: "USR", share: 8.87 }, { shortName: "UDMR", share: 6.19 }, { shortName: "ALDE", share: 5.62 }], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/parl-2016" },
    { id: "parl-2020", year: 2020, heldOn: "2020-12-06", topLists: [{ shortName: "PSD", share: 28.9 }, { shortName: "PNL", share: 25.19 }, { shortName: "USR PLUS", share: 15.37 }, { shortName: "AUR", share: 9.08 }, { shortName: "UDMR", share: 5.74 }], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/parl-2020" },
    { id: "parl-2024", year: 2024, heldOn: "2024-12-01", topLists: [{ shortName: "PSD", share: 21.96 }, { shortName: "AUR", share: 18.01 }, { shortName: "PNL", share: 13.2 }, { shortName: "USR", share: 12.4 }, { shortName: "UDMR", share: 6.33 }], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/parl-2024" },
    // Narrow lead (< 1 percentage point): must be skipped as ambiguous.
    { id: "parl-close", year: 2008, heldOn: "2008-11-30", topLists: [{ shortName: "PSD", share: 33.1 }, { shortName: "PDL", share: 32.36 }, { shortName: "PNL", share: 18.57 }, { shortName: "UDMR", share: 6.17 }], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/parl-2008" },
  ],
  partyEvents: [
    { id: "ev-fsn-pd", date: "1993-05-28", eventType: "party_renamed", fromNames: ["FSN"], toNames: ["PD"], title: { ro: "FSN devine PD", en: "FSN becomes PD" }, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/parties/pd" },
    { id: "ev-pdsr-psd", date: "2001-06-16", eventType: "party_merged", fromNames: ["PDSR", "PSDR"], toNames: ["PSD"], title: { ro: "Fuziunea PDSR–PSDR în PSD", en: "PDSR–PSDR merger into PSD" }, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/parties/psd" },
    { id: "ev-pro", date: "2017-05-29", eventType: "party_split", fromNames: ["PSD"], toNames: ["PRO România"], title: { ro: "Desprinderea PRO România", en: "PRO România split" }, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/parties/pro-romania" },
  ],
  budgetYears: [
    {
      year: 2024,
      topMinistries: [
        { name: "Ministerul Muncii și Solidarității Sociale", creditsMillionLei: 74200 },
        { name: "Ministerul Educației", creditsMillionLei: 57100 },
        { name: "Ministerul Apărării Naționale", creditsMillionLei: 39400 },
        { name: "Ministerul Transporturilor și Infrastructurii", creditsMillionLei: 30000 },
        { name: "Ministerul Afacerilor Interne", creditsMillionLei: 28100 },
      ],
      pageUrl: "https://cumvoteaza.ncmihai.dev/ro/buget?year=2024",
    },
    {
      // #1 leads #2 by < 10%: must be skipped.
      year: 2023,
      topMinistries: [
        { name: "Ministerul Muncii", creditsMillionLei: 50000 },
        { name: "Ministerul Educației", creditsMillionLei: 48000 },
        { name: "Ministerul Apărării Naționale", creditsMillionLei: 35000 },
        { name: "Ministerul Sănătății", creditsMillionLei: 22000 },
      ],
      pageUrl: "https://cumvoteaza.ncmihai.dev/ro/buget?year=2023",
    },
  ],
  sources: [{ label: "CumVoteaza", url: "https://cumvoteaza.ncmihai.dev/ro" }],
};

describe("milionar question generator", () => {
  it("produces deterministic output for the same seed", () => {
    const a = generateQuestionPool(BASE_DATA, 12345);
    const b = generateQuestionPool(BASE_DATA, 12345);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(15);
    expect(mulberry32(7)()).toBe(mulberry32(7)());
  });

  it("generates unambiguous full-year president questions and Tier-3 interim president questions", () => {
    const pool = generateQuestionPool(BASE_DATA, 42);
    const presYear = pool.filter((q) => q.id.startsWith("pres-year-"));
    // 2014 is a handover year (Băsescu -> Iohannis), 2007 had an interim period: neither should appear as full-year question.
    const years = presYear.map((q) => q.id);
    expect(years).toContain("pres-year-2016");
    expect(years).not.toContain("pres-year-2014");
    expect(years).not.toContain("pres-year-2007");
    for (const q of presYear) expect(q.tier).toBe(1);

    const interim = pool.filter((q) => q.id.startsWith("pres-interim-"));
    expect(interim.map((q) => q.id)).toEqual(expect.arrayContaining(["pres-interim-2007", "pres-interim-2012", "pres-interim-2025"]));
    for (const q of interim) expect(q.tier).toBe(3);
  });

  it("merges consecutive non-acting PM cabinets and excludes acting or sitting cabinets (Review Focus #4)", () => {
    const tenures = mergeConsecutiveTenures(BASE_DATA.governments);
    const ponta = tenures.find((t) => t.primeMinister === "Victor Ponta");
    expect(ponta).toBeDefined();
    expect(ponta?.startsOn).toBe("2012-05-07");
    expect(ponta?.endsOn).toBe("2015-11-05");
    expect(ponta?.cabinets).toHaveLength(4);
    expect(tenures.some((t) => t.primeMinister === "Cătălin Predoiu")).toBe(false);
    expect(tenures.some((t) => t.primeMinister === "Ion Popescu")).toBe(false);

    const ciolacu = tenures.find((t) => t.primeMinister === "Marcel Ciolacu");
    expect(ciolacu?.startsOn).toBe("2023-06-15");
    expect(ciolacu?.endsOn).toBe("2025-05-06");

    const pool = generateQuestionPool(BASE_DATA, 42);
    const tenureQ = pool.find((q) => q.id === "gov-tenure-longest");
    expect(tenureQ).toBeDefined();
    expect(tenureQ?.tier).toBe(3);
  });

  it("excludes acting cabinets from PM and coalition questions and respects era tiers", () => {
    const pool = generateQuestionPool(BASE_DATA, 42);
    const pmQuestions = pool.filter((q) => q.id.startsWith("gov-pm-"));
    expect(pmQuestions.length).toBeGreaterThan(0);
    for (const q of pmQuestions) {
      expect(q.choices[q.answerIndex].ro).not.toBe("Cătălin Predoiu");
    }
    const nastaseQ = pmQuestions.find((q) => q.choices[q.answerIndex].ro === "Adrian Năstase");
    expect(nastaseQ?.tier).toBe(3);
    const ciucaQ = pmQuestions.find((q) => q.choices[q.answerIndex].ro === "Nicolae Ciucă");
    expect(ciucaQ?.tier).toBe(1);

    const coalitionQs = pool.filter((q) => q.id.startsWith("gov-coalition-"));
    expect(coalitionQs.length).toBeGreaterThan(0);
    for (const q of coalitionQs) expect(q.tier).toBe(2);
  });

  it("generates presidential, parliamentary, motion, party-lineage, and budget questions with margin guards", () => {
    const pool = generateQuestionPool(BASE_DATA, 42);
    expect(pool.some((q) => q.id === "elec-pres-first-2014" && q.tier === 1)).toBe(true);
    expect(pool.some((q) => q.id === "elec-pres-runner-2014" && q.tier === 2)).toBe(true);
    expect(pool.some((q) => q.id === "elec-parl-top-2024" && q.tier === 2)).toBe(true);
    // 2008 parliamentary lead < 1 percentage point -> skipped
    expect(pool.some((q) => q.id === "elec-parl-top-2008")).toBe(false);
    expect(pool.some((q) => q.id === "motion-m-2026" && q.tier === 2)).toBe(true);
    expect(pool.some((q) => q.id === "party-ev-fsn-pd")).toBe(true);
    expect(pool.some((q) => q.id === "party-ev-pdsr-psd")).toBe(true);
    expect(pool.some((q) => q.id === "party-ev-pro")).toBe(true);
    expect(pool.some((q) => q.id === "budget-top-2024" && q.tier === 3)).toBe(true);
    // 2023 budget lead < 10% -> skipped
    expect(pool.some((q) => q.id === "budget-top-2023")).toBe(false);
  });

  it("deduplicates case/diacritic colliding names and never leaks the answer in clues (Review Focus #1 & #2)", () => {
    const dirty: MilionarData = {
      ...BASE_DATA,
      presidents: [
        ...BASE_DATA.presidents,
        { id: "p-dup-case", name: "ION ILIESCU", slug: "ion-iliescu", interim: false, startsOn: "1990-06-20", endsOn: "1991-01-01", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/ion-iliescu" },
        { id: "p-dup-diac", name: "Traian Basescu", slug: "traian-basescu", interim: false, startsOn: "2005-01-01", endsOn: "2005-02-01", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presedinti/traian-basescu" },
      ],
    };
    const pool = generateQuestionPool(dirty, 99);
    expect(pool.length).toBeGreaterThan(10);
    for (const q of pool) {
      const foldedRo = q.choices.map((c) => foldKey(c.ro));
      const foldedEn = q.choices.map((c) => foldKey(c.en));
      expect(new Set(foldedRo).size, `${q.id} distinct ro choices`).toBe(4);
      expect(new Set(foldedEn).size, `${q.id} distinct en choices`).toBe(4);

      const ansRo = foldKey(q.choices[q.answerIndex].ro);
      const ansEn = foldKey(q.choices[q.answerIndex].en);
      expect(foldKey(q.clue.ro), `${q.id} clue ro leaks ${ansRo}`).not.toContain(ansRo);
      expect(foldKey(q.clue.en), `${q.id} clue en leaks ${ansEn}`).not.toContain(ansEn);
    }
  });

  it("merges valid extraQuestions and skips malformed extraQuestions", () => {
    const validExtra: MilionarQuestion = {
      id: "extra-1",
      category: "extra",
      tier: 1,
      topicKey: "extra-const-art-103",
      prompt: { ro: "Ce cameră votează învestirea Guvernului?", en: "Which body votes on government investiture?" },
      choices: [
        { ro: "Ședința comună a ambelor Camere", en: "Joint sitting of both Chambers" },
        { ro: "Doar Senatul", en: "Only the Senate" },
        { ro: "Doar Camera Deputaților", en: "Only the Chamber of Deputies" },
        { ro: "Curtea Constituțională", en: "The Constitutional Court" },
      ],
      answerIndex: 0,
      clue: { ro: "Constituția României, art. 103.", en: "Romanian Constitution, art. 103." },
      explanation: { ro: "Guvernul primește votul de încredere în ședința comună.", en: "The government receives its confidence vote in a joint sitting." },
      source: { label: "CumVoteaza", url: "https://cumvoteaza.ncmihai.dev/ro" },
    };
    const brokenExtra: MilionarQuestion = {
      ...validExtra,
      id: "extra-dup",
      choices: [
        { ro: "PSD", en: "PSD" },
        { ro: "psd", en: "psd" },
        { ro: "PNL", en: "PNL" },
        { ro: "USR", en: "USR" },
      ],
    };
    const pool = generateQuestionPool({ ...BASE_DATA, extraQuestions: [validExtra, brokenExtra] }, 7);
    expect(pool.some((q) => q.id === "extra-1")).toBe(true);
    expect(pool.some((q) => q.id === "extra-dup")).toBe(false);
  });

  it("blocks hyphenated full-name vs short-name collisions (e.g. Nicușor-Daniel Dan vs Nicușor Dan) and uses singular phrasing for 1-party absorptions", () => {
    const withRealStyleNames: MilionarData = {
      ...BASE_DATA,
      presidentialElections: [
        ...BASE_DATA.presidentialElections.filter((e) => e.year !== 2025),
        { id: "pres-2025-r2", year: 2025, heldOn: "2025-05-18", firstPlace: "Nicușor-Daniel Dan", firstShare: 53.6, runnerUp: "George-Nicolae Simion", runnerUpShare: 46.4, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections/pres-2025-r2" },
      ],
      partyEvents: [
        ...BASE_DATA.partyEvents,
        { id: "ev-plus-usr", date: "2021-04-16", eventType: "party_merged", fromNames: ["PLUS"], toNames: ["USR"], title: { ro: "PLUS fuzionează cu USR", en: "PLUS merges with USR" }, pageUrl: "https://cumvoteaza.ncmihai.dev/ro/parties/usr" },
      ],
    };
    for (let s = 1; s <= 10; s += 1) {
      const pool = generateQuestionPool(withRealStyleNames, s);
      const q2025 = pool.find((q) => q.id === "elec-pres-first-2025");
      expect(q2025).toBeDefined();
      const surnames = q2025!.choices.map((c) => foldKey(c.ro).split(" ").at(-1));
      expect(new Set(surnames).size, `seed ${s} duplicate surname in ${q2025!.choices.map((c) => c.ro).join(", ")}`).toBe(4);
    }
    const pool = generateQuestionPool(withRealStyleNames, 42);
    const qPlus = pool.find((q) => q.id === "party-ev-plus-usr");
    expect(qPlus).toBeDefined();
    expect(qPlus!.prompt.ro).not.toMatch(/din unirea PLUS/);
    expect(qPlus!.prompt.ro).toMatch(/PLUS/);
  });

  it("excludes sitting (endsOn=null) cabinets from past-month PM questions, keeps electoral alliances out of single-party pools, formats bare cabinet names, spans full interim runs, localizes EN source labels, and gives non-tautological party clues (Fixes #3-#8)", () => {
    const data: MilionarData = {
      ...BASE_DATA,
      presidents: [
        ...BASE_DATA.presidents.filter((p) => p.id !== "p-bolojan"),
        // Split interim run (like Bolojan Feb-May 2025) must span 12.02.2025..26.05.2025, not stop at 21.02.2025.
        { id: "p-bolojan-a", name: "Ilie Bolojan", slug: "ilie-bolojan", interim: true, startsOn: "2025-02-12", endsOn: "2025-02-21", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presidency/presidents/ilie-bolojan" },
        { id: "p-bolojan-b", name: "Ilie Bolojan", slug: "ilie-bolojan", interim: true, startsOn: "2025-02-21", endsOn: "2025-05-26", pageUrl: "https://cumvoteaza.ncmihai.dev/ro/presidency/presidents/ilie-bolojan" },
      ],
      governments: [
        ...BASE_DATA.governments.filter((g) => g.id !== "g-ponta-1"),
        // Bare DB cabinet name without "Guvernul" prefix (like real DB rows "Văcăroiu", "Ponta I")
        { id: "g-ponta-1", slug: "ponta-i", name: "Ponta I", primeMinister: "Victor Ponta", acting: false, startsOn: "2012-05-07", endsOn: "2012-12-21", parties: ["PNL", "PSD"], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/governments/ponta-i" },
      ],
      parliamentaryElections: [
        ...BASE_DATA.parliamentaryElections,
        { id: "parl-2012", year: 2012, heldOn: "2012-12-09", topLists: [{ shortName: "UNIUNEA SOCIAL LIBERALĂ", share: 58.73 }, { shortName: "ALIANȚA ROMÂNIA DREAPTĂ", share: 16.54 }, { shortName: "PP-DD", share: 14.02 }, { shortName: "UDMR", share: 5.14 }], pageUrl: "https://cumvoteaza.ncmihai.dev/ro/elections?election=parl-2012" },
      ],
    };

    const pool = generateQuestionPool(data, 42);

    // Fix #3: sitting cabinet (endsOn === null, slug "actual") MUST NOT generate a past-month PM question.
    expect(pool.some((q) => q.id === "gov-pm-actual")).toBe(false);

    // Fix #4: alliances from parliamentaryElections.topLists MUST NOT pollute single-party pools.
    for (const q of pool.filter((item) => item.id.startsWith("gov-coalition-") || item.id.startsWith("party-"))) {
      for (const c of q.choices) {
        expect(c.ro).not.toBe("UNIUNEA SOCIAL LIBERALĂ");
        expect(c.ro).not.toBe("ALIANȚA ROMÂNIA DREAPTĂ");
        expect(c.ro).not.toBe("USR PLUS");
      }
    }

    // Fix #5: English source labels populated & bare cabinet name "Ponta I" gets "Guvernul Ponta I" / "the Ponta I government".
    const pontaCoal = pool.find((q) => q.id === "gov-coalition-ponta-i");
    expect(pontaCoal?.prompt.ro).toContain("Guvernul Ponta I");
    expect(pontaCoal?.prompt.en).toContain("the Ponta I government");
    for (const q of pool) {
      expect(q.source.labelEn?.trim(), `${q.id} missing source.labelEn`).toBeTruthy();
    }

    // Fix #6: 2025 acting president clue & explanation span full 12.02.2025..26.05.2025.
    const interim2025 = pool.find((q) => q.id === "pres-interim-2025");
    expect(interim2025?.clue.ro).toContain("26.05.2025");
    expect(interim2025?.explanation.ro).toContain("26.05.2025");

    // Fix #8: Party-history clues include exact month/day (not just the year already in prompt).
    const pdsrQ = pool.find((q) => q.id === "party-ev-pdsr-psd");
    expect(pdsrQ?.clue.ro).toContain("16.06.2001");
    expect(pdsrQ?.clue.en).toContain("2001-06-16");
  });
});
