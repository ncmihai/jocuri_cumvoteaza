import type { Text } from "../../types";
import { MONTH_NAMES, T, fill } from "./text";
import type {
  GovernmentFact,
  MilionarData,
  MilionarQuestion,
  QuestionCategory,
  QuestionTier,
  SourceRef,
} from "./types";

/** Deterministic Mulberry32 PRNG returning numbers in [0, 1). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Accent-folded, case-folded, whitespace-collapsed key for deduplication and leak checks. */
export function foldKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function sameText(value: string): Text {
  return { ro: value, en: value };
}

function parseIsoUtc(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function daysBetween(startIso: string, endIso: string): number {
  const a = parseIsoUtc(startIso);
  const b = parseIsoUtc(endIso);
  if (a === null || b === null || b < a) return 0;
  return Math.round((b - a) / 86_400_000);
}

function formatDate(iso: string, locale: "ro" | "en"): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m && locale === "ro" ? `${m[3]}.${m[2]}.${m[1]}` : iso;
}

function formatGovName(raw: string, locale: "ro" | "en"): string {
  const trimmed = raw.trim();
  const bare = trimmed.replace(/^Guvernul\s+/i, "");
  if (locale === "ro") {
    return /^Guvernul\b/i.test(trimmed) ? trimmed : `Guvernul ${bare}`;
  }
  return `the ${bare} government`;
}

function localizedSource(text: Text, url: string): SourceRef {
  return { label: text.ro, labelEn: text.en, url };
}

function formatYear(iso: string): number {
  return Number(iso.slice(0, 4));
}

function shuffleWith<TItem>(items: readonly TItem[], rng: () => number): TItem[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function uniqueByFold(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of names) {
    const trimmed = raw.trim();
    const key = foldKey(trimmed);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.sort((a, b) => foldKey(a).localeCompare(foldKey(b)));
}

function surnameKey(name: string): string {
  const parts = foldKey(name).split(" ").filter(Boolean);
  return parts[parts.length - 1] ?? "";
}

/**
 * Picks person distractors ensuring no two choices share a surname (prevents real-data collisions
 * like "Nicușor-Daniel Dan" from AEP vs "Nicușor Dan" from decrees, or "Victor-Viorel Ponta" vs "Victor Ponta").
 */
function pickPersonDistractors(
  pool: readonly string[],
  exclude: readonly string[],
  count: number,
  rng: () => number,
): string[] | null {
  const blockedKeys = new Set(exclude.map(foldKey));
  const blockedSurnames = new Set(exclude.map(surnameKey).filter(Boolean));
  const shuffled = shuffleWith(uniqueByFold(pool), rng);
  const picked: string[] = [];
  for (const candidate of shuffled) {
    const k = foldKey(candidate);
    const s = surnameKey(candidate);
    if (blockedKeys.has(k) || (s && blockedSurnames.has(s))) continue;
    blockedKeys.add(k);
    if (s) blockedSurnames.add(s);
    picked.push(candidate);
    if (picked.length === count) return picked;
  }
  return null;
}

function pickDistractors(
  pool: readonly string[],
  exclude: readonly string[],
  count: number,
  rng: () => number,
): string[] | null {
  const blocked = new Set(exclude.map(foldKey));
  const candidates = uniqueByFold(pool).filter((item) => !blocked.has(foldKey(item)));
  if (candidates.length < count) return null;
  return shuffleWith(candidates, rng).slice(0, count);
}

function clueLeaksAnswer(clue: Text, answer: Text): boolean {
  const ansRo = foldKey(answer.ro);
  const ansEn = foldKey(answer.en);
  if (ansRo && foldKey(clue.ro).includes(ansRo)) return true;
  if (ansEn && foldKey(clue.en).includes(ansEn)) return true;
  return false;
}

function finalizeQuestion(
  params: {
    id: string;
    category: QuestionCategory;
    tier: QuestionTier;
    topicKey: string;
    prompt: Text;
    answer: Text;
    distractors: [Text, Text, Text];
    clue: Text;
    fallbackClue?: Text;
    explanation: Text;
    source: SourceRef;
  },
  rng: () => number,
): MilionarQuestion | null {
  const tagged = [
    { text: params.answer, isAnswer: true },
    ...params.distractors.map((text) => ({ text, isAnswer: false })),
  ];
  const roKeys = new Set(tagged.map((c) => foldKey(c.text.ro)));
  const enKeys = new Set(tagged.map((c) => foldKey(c.text.en)));
  if (roKeys.size !== 4 || enKeys.size !== 4) return null;
  if (roKeys.has("") || enKeys.has("")) return null;

  let clue = params.clue;
  if (clueLeaksAnswer(clue, params.answer)) {
    if (params.fallbackClue && !clueLeaksAnswer(params.fallbackClue, params.answer)) {
      clue = params.fallbackClue;
    } else {
      return null;
    }
  }

  const shuffled = shuffleWith(tagged, rng);
  const answerIndex = shuffled.findIndex((c) => c.isAnswer) as 0 | 1 | 2 | 3;
  return {
    id: params.id,
    category: params.category,
    tier: params.tier,
    topicKey: params.topicKey,
    prompt: params.prompt,
    choices: [shuffled[0]!.text, shuffled[1]!.text, shuffled[2]!.text, shuffled[3]!.text],
    answerIndex,
    clue,
    explanation: params.explanation,
    source: params.source,
  };
}

export interface MergedTenure {
  primeMinister: string;
  startsOn: string;
  endsOn: string;
  days: number;
  cabinets: string[];
  pageUrl: string;
}

/**
 * Merges consecutive non-acting cabinets led by the same Prime Minister (gap <= 3 days) into one continuous tenure.
 * Excludes acting cabinets and currently sitting cabinets (`endsOn === null`) so duration comparisons stay fair.
 */
export function mergeConsecutiveTenures(governments: readonly GovernmentFact[]): MergedTenure[] {
  const closed = [...governments]
    .filter((g) => !g.acting && g.endsOn !== null && g.primeMinister.trim() !== "")
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.id.localeCompare(b.id));

  const merged: MergedTenure[] = [];
  for (const gov of closed) {
    const end = gov.endsOn!;
    const prev = merged[merged.length - 1];
    if (prev && foldKey(prev.primeMinister) === foldKey(gov.primeMinister)) {
      const gap = daysBetween(prev.endsOn, gov.startsOn);
      const prevEndMs = parseIsoUtc(prev.endsOn);
      const nextStartMs = parseIsoUtc(gov.startsOn);
      const overlapsOrTouches = prevEndMs !== null && nextStartMs !== null && nextStartMs <= prevEndMs + 3 * 86_400_000;
      if (overlapsOrTouches || gap <= 3) {
        const nextEnd = end > prev.endsOn ? end : prev.endsOn;
        prev.endsOn = nextEnd;
        prev.days = daysBetween(prev.startsOn, prev.endsOn);
        prev.cabinets.push(gov.name);
        continue;
      }
    }
    merged.push({
      primeMinister: gov.primeMinister,
      startsOn: gov.startsOn,
      endsOn: end,
      days: daysBetween(gov.startsOn, end),
      cabinets: [gov.name],
      pageUrl: gov.pageUrl,
    });
  }
  return merged;
}

function overlapDaysInYear(startsOn: string, endsOn: string, year: number): number {
  const yStart = Date.UTC(year, 0, 1);
  const yEnd = Date.UTC(year, 11, 31);
  const s = parseIsoUtc(startsOn);
  const e = parseIsoUtc(endsOn);
  if (s === null || e === null) return 0;
  const from = Math.max(s, yStart);
  const to = Math.min(e, yEnd);
  if (to < from) return 0;
  return Math.round((to - from) / 86_400_000) + 1;
}

function buildPresidentQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const sorted = [...data.presidents].sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.id.localeCompare(b.id));
  const allNames = uniqueByFold(sorted.map((p) => p.name));
  if (allNames.length < 4) return out;

  // Compute min/max year covered across all presidential decree runs.
  let minYear = Infinity;
  let maxYear = -Infinity;
  for (const p of sorted) {
    const sy = formatYear(p.startsOn);
    const ey = formatYear(p.endsOn);
    if (Number.isFinite(sy)) minYear = Math.min(minYear, sy);
    if (Number.isFinite(ey)) maxYear = Math.max(maxYear, ey);
  }
  if (!Number.isFinite(minYear) || !Number.isFinite(maxYear)) return out;

  // 1) Full-year non-interim presidents (Tier 1)
  for (let year = minYear; year <= maxYear; year += 1) {
    const overlapping = sorted.filter((p) => overlapDaysInYear(p.startsOn, p.endsOn, year) > 0);
    if (overlapping.some((p) => p.interim)) continue;
    const distinctHolders = uniqueByFold(overlapping.map((p) => p.name));
    if (distinctHolders.length !== 1) continue;
    const holder = distinctHolders[0]!;
    const holderTerms = overlapping.filter((p) => foldKey(p.name) === foldKey(holder));
    const totalDays = holderTerms.reduce((sum, p) => sum + overlapDaysInYear(p.startsOn, p.endsOn, year), 0);
    if (totalDays < 335) continue;

    const primary = holderTerms[0]!;
    const distractors = pickPersonDistractors(allNames, [holder], 3, rng);
    if (!distractors) continue;

    const fromYear = formatYear(primary.startsOn);
    const toText = primary.current ? T.presentDay : sameText(String(formatYear(primary.endsOn)));

    const q = finalizeQuestion(
      {
        id: `pres-year-${year}`,
        category: "presidents",
        tier: 1,
        topicKey: `pres-year-${year}`,
        prompt: {
          ro: fill(T.qPresYear.ro, { year }),
          en: fill(T.qPresYear.en, { year }),
        },
        answer: sameText(holder),
        distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
        clue: {
          ro: fill(T.cPresYear.ro, { from: fromYear, to: toText.ro }),
          en: fill(T.cPresYear.en, { from: fromYear, to: toText.en }),
        },
        explanation: {
          ro: fill(T.ePresYear.ro, { name: holder, from: fromYear, to: toText.ro }),
          en: fill(T.ePresYear.en, { name: holder, from: fromYear, to: toText.en }),
        },
        source: localizedSource(T.sourcePresidents, primary.pageUrl),
      },
      rng,
    );
    if (q) out.push(q);
  }

  // 2) Acting/interim presidents (Tier 3)
  const interimsByYear = new Map<number, typeof sorted>();
  for (const p of sorted) {
    if (!p.interim) continue;
    const y = formatYear(p.startsOn);
    const list = interimsByYear.get(y) ?? [];
    list.push(p);
    interimsByYear.set(y, list);
  }
  for (const [year, entries] of [...interimsByYear.entries()].sort((a, b) => a[0] - b[0])) {
    const distinct = uniqueByFold(entries.map((e) => e.name));
    if (distinct.length !== 1) continue;
    const holder = distinct[0]!;
    const primary = entries[0]!;
    const spanStart = entries.reduce((min, e) => (e.startsOn < min ? e.startsOn : min), primary.startsOn);
    const spanEnd = entries.reduce((max, e) => (e.endsOn > max ? e.endsOn : max), primary.endsOn);
    const distractors = pickPersonDistractors(allNames, [holder], 3, rng);
    if (!distractors) continue;

    const q = finalizeQuestion(
      {
        id: `pres-interim-${year}`,
        category: "presidents",
        tier: 3,
        topicKey: `pres-interim-${year}`,
        prompt: {
          ro: fill(T.qPresInterim.ro, { year }),
          en: fill(T.qPresInterim.en, { year }),
        },
        answer: sameText(holder),
        distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
        clue: {
          ro: fill(T.cPresInterim.ro, { from: formatDate(spanStart, "ro"), to: formatDate(spanEnd, "ro") }),
          en: fill(T.cPresInterim.en, { from: formatDate(spanStart, "en"), to: formatDate(spanEnd, "en") }),
        },
        explanation: {
          ro: fill(T.ePresInterim.ro, { name: holder, from: formatDate(spanStart, "ro"), to: formatDate(spanEnd, "ro") }),
          en: fill(T.ePresInterim.en, { name: holder, from: formatDate(spanStart, "en"), to: formatDate(spanEnd, "en") }),
        },
        source: localizedSource(T.sourcePresidents, primary.pageUrl),
      },
      rng,
    );
    if (q) out.push(q);
  }

  return out;
}

function pickCleanMonthForGov(gov: GovernmentFact, allGovs: readonly GovernmentFact[]): { year: number; monthIndex: number } | null {
  // Never synthesize a future end date for a sitting cabinet (`endsOn === null`).
  if (gov.endsOn === null) return null;
  const startMs = parseIsoUtc(gov.startsOn);
  const endMs = parseIsoUtc(gov.endsOn);
  if (startMs === null || endMs === null || endMs <= startMs) return null;

  const startDate = new Date(startMs);
  const endDate = new Date(endMs);
  const candidates: Array<{ year: number; monthIndex: number }> = [];
  let y = startDate.getUTCFullYear();
  let m = startDate.getUTCMonth();

  while (y < endDate.getUTCFullYear() || (y === endDate.getUTCFullYear() && m <= endDate.getUTCMonth())) {
    const mStart = Date.UTC(y, m, 1);
    const mEnd = Date.UTC(y, m + 1, 0);
    if (startMs <= mStart && endMs >= mEnd) {
      // Ensure NO other government (acting or non-acting) overlaps this entire month.
      const otherOverlaps = allGovs.some((other) => {
        if (other.id === gov.id) return false;
        const os = parseIsoUtc(other.startsOn);
        const oe = other.endsOn ? parseIsoUtc(other.endsOn) : Date.UTC(2099, 0, 1);
        if (os === null || oe === null) return false;
        return os <= mEnd && oe >= mStart;
      });
      if (!otherOverlaps) candidates.push({ year: y, monthIndex: m });
    }
    m += 1;
    if (m === 12) {
      m = 0;
      y += 1;
    }
  }
  if (candidates.length === 0) return null;
  return candidates[Math.floor(candidates.length / 2)]!;
}

function buildGovernmentQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const allGovs = [...data.governments].sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.id.localeCompare(b.id));
  const nonActing = allGovs.filter((g) => !g.acting && g.primeMinister.trim() !== "");
  const pmPool = uniqueByFold(nonActing.map((g) => g.primeMinister));

  // 1) Who was Prime Minister in [Month Year]?
  if (pmPool.length >= 4) {
    for (const gov of nonActing) {
      const slot = pickCleanMonthForGov(gov, allGovs);
      if (!slot) continue;
      const month = MONTH_NAMES[slot.monthIndex]!;
      const distractors = pickPersonDistractors(pmPool, [gov.primeMinister], 3, rng);
      if (!distractors) continue;

      const tier: QuestionTier = slot.year >= 2015 ? 1 : slot.year >= 2004 ? 2 : 3;
      const fromYear = formatYear(gov.startsOn);
      const toText = gov.endsOn ? sameText(String(formatYear(gov.endsOn))) : T.presentDay;
      const clue: Text =
        gov.parties.length > 0
          ? {
              ro: fill(T.cGovPm.ro, { parties: gov.parties.join(", ") }),
              en: fill(T.cGovPm.en, { parties: gov.parties.join(", ") }),
            }
          : {
              ro: fill(T.cGovPmNoParties.ro, { from: fromYear, to: toText.ro }),
              en: fill(T.cGovPmNoParties.en, { from: fromYear, to: toText.en }),
            };

      const q = finalizeQuestion(
        {
          id: `gov-pm-${gov.slug}`,
          category: "governments",
          tier,
          topicKey: `gov-${gov.slug}`,
          prompt: {
            ro: fill(T.qGovPm.ro, { month: month.ro, year: slot.year }),
            en: fill(T.qGovPm.en, { month: month.en, year: slot.year }),
          },
          answer: sameText(gov.primeMinister),
          distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
          clue,
          fallbackClue: {
            ro: fill(T.cGovPmNoParties.ro, { from: fromYear, to: toText.ro }),
            en: fill(T.cGovPmNoParties.en, { from: fromYear, to: toText.en }),
          },
          explanation: {
            ro: fill(T.eGovPm.ro, { month: month.ro, year: slot.year, gov: formatGovName(gov.name, "ro"), pm: gov.primeMinister }),
            en: fill(T.eGovPm.en, { month: month.en, year: slot.year, gov: formatGovName(gov.name, "en"), pm: gov.primeMinister }),
          },
          source: localizedSource(T.sourceGovernments, gov.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    }
  }

  // 2) Which party was part of [Gov] ([Year])? (Tier 2)
  // Single-party pool only (governments + party events) — never ballot alliances from parliamentaryElections.
  const partyPool = uniqueByFold([
    ...nonActing.flatMap((g) => g.parties),
    ...data.partyEvents.flatMap((e) => [...e.fromNames, ...e.toNames]),
  ]);
  if (partyPool.length >= 4) {
    for (const gov of nonActing) {
      if (gov.parties.length < 1 || gov.parties.length > 3) continue;
      const year = formatYear(gov.startsOn);
      const pickedParty = shuffleWith(gov.parties, rng)[0]!;
      const distractors = pickDistractors(partyPool, gov.parties, 3, rng);
      if (!distractors) continue;

      const fromYear = formatYear(gov.startsOn);
      const toText = gov.endsOn ? sameText(String(formatYear(gov.endsOn))) : T.presentDay;
      const q = finalizeQuestion(
        {
          id: `gov-coalition-${gov.slug}`,
          category: "governments",
          tier: 2,
          topicKey: `gov-${gov.slug}`,
          prompt: {
            ro: fill(T.qGovCoalition.ro, { gov: formatGovName(gov.name, "ro"), year }),
            en: fill(T.qGovCoalition.en, { gov: formatGovName(gov.name, "en"), year }),
          },
          answer: sameText(pickedParty),
          distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
          clue: {
            ro: fill(T.cGovCoalition.ro, { pm: gov.primeMinister, year }),
            en: fill(T.cGovCoalition.en, { pm: gov.primeMinister, year }),
          },
          explanation: {
            ro: fill(T.eGovCoalition.ro, { gov: formatGovName(gov.name, "ro"), from: fromYear, to: toText.ro, parties: gov.parties.join(", ") }),
            en: fill(T.eGovCoalition.en, { gov: formatGovName(gov.name, "en"), from: fromYear, to: toText.en, parties: gov.parties.join(", ") }),
          },
          source: localizedSource(T.sourceGovernments, gov.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    }
  }

  // 3) Longest continuous PM tenure (Tier 3)
  const tenures = mergeConsecutiveTenures(allGovs);
  // Keep each PM's longest continuous tenure so one PM never appears twice.
  const bestByPm = new Map<string, MergedTenure>();
  for (const t of tenures) {
    const key = foldKey(t.primeMinister);
    const cur = bestByPm.get(key);
    if (!cur || t.days > cur.days) bestByPm.set(key, t);
  }
  const rankedTenures = [...bestByPm.values()].sort((a, b) => b.days - a.days || foldKey(a.primeMinister).localeCompare(foldKey(b.primeMinister)));
  if (rankedTenures.length >= 4) {
    const top = rankedTenures[0]!;
    const shorter = rankedTenures.filter((t) => foldKey(t.primeMinister) !== foldKey(top.primeMinister) && top.days - t.days >= 180);
    if (shorter.length >= 3) {
      const picks = shuffleWith(shorter, rng).slice(0, 3);
      const months = Math.max(1, Math.round(top.days / 30.4));
      const q = finalizeQuestion(
        {
          id: "gov-tenure-longest",
          category: "governments",
          tier: 3,
          topicKey: "gov-tenure-longest",
          prompt: T.qTenureLongest,
          answer: sameText(top.primeMinister),
          distractors: [sameText(picks[0]!.primeMinister), sameText(picks[1]!.primeMinister), sameText(picks[2]!.primeMinister)],
          clue: {
            ro: fill(T.cTenureLongest.ro, { months }),
            en: fill(T.cTenureLongest.en, { months }),
          },
          explanation: {
            ro: fill(T.eTenureLongest.ro, { pm: top.primeMinister, from: formatDate(top.startsOn, "ro"), to: formatDate(top.endsOn, "ro"), days: top.days }),
            en: fill(T.eTenureLongest.en, { pm: top.primeMinister, from: formatDate(top.startsOn, "en"), to: formatDate(top.endsOn, "en"), days: top.days }),
          },
          source: localizedSource(T.sourceGovernments, top.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    }
  }

  return out;
}

function buildElectionQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const presSorted = [...data.presidentialElections].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  const candidatePool = uniqueByFold([
    ...presSorted.flatMap((e) => [e.firstPlace, e.runnerUp]),
    ...data.presidents.map((p) => p.name),
  ]);

  if (candidatePool.length >= 4) {
    for (const elec of presSorted) {
      // Tier 1: first place in round 2
      const firstDistractors = pickPersonDistractors(candidatePool, [elec.firstPlace], 3, rng);
      if (firstDistractors) {
        const q = finalizeQuestion(
          {
            id: `elec-pres-first-${elec.year}`,
            category: "elections",
            tier: 1,
            topicKey: `elec-pres-${elec.year}`,
            prompt: {
              ro: fill(T.qPresElecFirst.ro, { year: elec.year }),
              en: fill(T.qPresElecFirst.en, { year: elec.year }),
            },
            answer: sameText(elec.firstPlace),
            distractors: [sameText(firstDistractors[0]!), sameText(firstDistractors[1]!), sameText(firstDistractors[2]!)],
            clue: {
              ro: fill(T.cPresElecFirst.ro, { runnerUp: elec.runnerUp, share: elec.runnerUpShare }),
              en: fill(T.cPresElecFirst.en, { runnerUp: elec.runnerUp, share: elec.runnerUpShare }),
            },
            explanation: {
              ro: fill(T.ePresElecFirst.ro, { year: elec.year, first: elec.firstPlace, firstShare: elec.firstShare, runnerUp: elec.runnerUp, runnerUpShare: elec.runnerUpShare }),
              en: fill(T.ePresElecFirst.en, { year: elec.year, first: elec.firstPlace, firstShare: elec.firstShare, runnerUp: elec.runnerUp, runnerUpShare: elec.runnerUpShare }),
            },
            source: localizedSource(T.sourceElections, elec.pageUrl),
          },
          rng,
        );
        if (q) out.push(q);
      }

      // Tier 2: runner-up in round 2
      const runnerDistractors = pickPersonDistractors(candidatePool, [elec.runnerUp], 3, rng);
      if (runnerDistractors) {
        const q = finalizeQuestion(
          {
            id: `elec-pres-runner-${elec.year}`,
            category: "elections",
            tier: 2,
            topicKey: `elec-pres-${elec.year}`,
            prompt: {
              ro: fill(T.qPresElecRunner.ro, { year: elec.year }),
              en: fill(T.qPresElecRunner.en, { year: elec.year }),
            },
            answer: sameText(elec.runnerUp),
            distractors: [sameText(runnerDistractors[0]!), sameText(runnerDistractors[1]!), sameText(runnerDistractors[2]!)],
            clue: {
              ro: fill(T.cPresElecRunner.ro, { first: elec.firstPlace, share: elec.firstShare }),
              en: fill(T.cPresElecRunner.en, { first: elec.firstPlace, share: elec.firstShare }),
            },
            explanation: {
              ro: fill(T.ePresElecRunner.ro, { year: elec.year, runnerUp: elec.runnerUp, runnerUpShare: elec.runnerUpShare, first: elec.firstPlace, firstShare: elec.firstShare }),
              en: fill(T.ePresElecRunner.en, { year: elec.year, runnerUp: elec.runnerUp, runnerUpShare: elec.runnerUpShare, first: elec.firstPlace, firstShare: elec.firstShare }),
            },
            source: localizedSource(T.sourceElections, elec.pageUrl),
          },
          rng,
        );
        if (q) out.push(q);
      }
    }
  }

  // Parliamentary top party (Tier 2)
  const parlSorted = [...data.parliamentaryElections].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  for (const elec of parlSorted) {
    if (elec.topLists.length < 4) continue;
    const first = elec.topLists[0]!;
    const second = elec.topLists[1]!;
    if (first.share - second.share < 1.0) continue;

    const distractors = pickDistractors(
      elec.topLists.slice(1).map((l) => l.shortName),
      [first.shortName],
      3,
      rng,
    );
    if (!distractors) continue;

    const q = finalizeQuestion(
      {
        id: `elec-parl-top-${elec.year}`,
        category: "elections",
        tier: 2,
        topicKey: `elec-parl-${elec.year}`,
        prompt: {
          ro: fill(T.qParlTop.ro, { year: elec.year }),
          en: fill(T.qParlTop.en, { year: elec.year }),
        },
        answer: sameText(first.shortName),
        distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
        clue: {
          ro: fill(T.cParlTop.ro, { share: first.share, second: second.shortName }),
          en: fill(T.cParlTop.en, { share: first.share, second: second.shortName }),
        },
        explanation: {
          ro: fill(T.eParlTop.ro, { year: elec.year, first: first.shortName, share: first.share }),
          en: fill(T.eParlTop.en, { year: elec.year, first: first.shortName, share: first.share }),
        },
        source: localizedSource(T.sourceElections, elec.pageUrl),
      },
      rng,
    );
    if (q) out.push(q);
  }

  return out;
}

function buildMotionQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const motions = [...data.motions].sort((a, b) => a.votedOn.localeCompare(b.votedOn) || a.id.localeCompare(b.id));
  const govNames = uniqueByFold(data.governments.filter((g) => !g.acting).map((g) => g.name));
  if (govNames.length < 4) return out;

  for (const motion of motions) {
    const ms = parseIsoUtc(motion.votedOn);
    if (ms === null) continue;
    const d = new Date(ms);
    const year = d.getUTCFullYear();
    const month = MONTH_NAMES[d.getUTCMonth()]!;
    const distractors = pickDistractors(govNames, [motion.governmentName], 3, rng);
    if (!distractors) continue;

    const clue: Text =
      motion.votesFor !== null
        ? {
            ro: fill(T.cMotion.ro, { date: formatDate(motion.votedOn, "ro"), votes: motion.votesFor }),
            en: fill(T.cMotion.en, { date: formatDate(motion.votedOn, "en"), votes: motion.votesFor }),
          }
        : {
            ro: fill(T.cMotionNoVotes.ro, { date: formatDate(motion.votedOn, "ro") }),
            en: fill(T.cMotionNoVotes.en, { date: formatDate(motion.votedOn, "en") }),
          };

    const q = finalizeQuestion(
      {
        id: `motion-${motion.id}`,
        category: "motions",
        tier: 2,
        topicKey: `motion-${motion.id}`,
        prompt: {
          ro: fill(T.qMotion.ro, { month: month.ro, year }),
          en: fill(T.qMotion.en, { month: month.en, year }),
        },
        answer: sameText(motion.governmentName),
        distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
        clue,
        explanation: {
          ro: fill(T.eMotion.ro, { gov: formatGovName(motion.governmentName, "ro"), pm: motion.primeMinister, date: formatDate(motion.votedOn, "ro") }),
          en: fill(T.eMotion.en, { gov: formatGovName(motion.governmentName, "en"), pm: motion.primeMinister, date: formatDate(motion.votedOn, "en") }),
        },
        source: localizedSource(T.sourceMotions, motion.pageUrl),
      },
      rng,
    );
    if (q) out.push(q);
  }

  return out;
}

function buildPartyEventQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const events = [...data.partyEvents].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  // Single-party pool only (party events + governments) — excludes electoral ballot alliances.
  const partyPool = uniqueByFold([
    ...events.flatMap((e) => [...e.fromNames, ...e.toNames]),
    ...data.governments.flatMap((g) => g.parties),
  ]);
  if (partyPool.length < 4) return out;

  for (const ev of events) {
    const year = formatYear(ev.date);
    if (!Number.isFinite(year)) continue;
    const blocked = [...ev.fromNames, ...ev.toNames];
    const dateRo = formatDate(ev.date, "ro");
    const dateEn = formatDate(ev.date, "en");

    if (ev.eventType === "party_renamed" && ev.fromNames.length === 1 && ev.toNames.length === 1) {
      const from = ev.fromNames[0]!;
      const to = ev.toNames[0]!;
      const distractors = pickDistractors(partyPool, blocked, 3, rng);
      if (!distractors) continue;
      const q = finalizeQuestion(
        {
          id: `party-${ev.id}`,
          category: "parties",
          tier: year < 2000 ? 3 : 2,
          topicKey: `party-${ev.id}`,
          prompt: { ro: fill(T.qPartyRenamed.ro, { to, year }), en: fill(T.qPartyRenamed.en, { to, year }) },
          answer: sameText(from),
          distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
          clue: { ro: fill(T.cPartyRenamed.ro, { date: dateRo }), en: fill(T.cPartyRenamed.en, { date: dateEn }) },
          explanation: { ro: fill(T.ePartyRenamed.ro, { year, from, to }), en: fill(T.ePartyRenamed.en, { year, from, to }) },
          source: localizedSource(T.sourceParties, ev.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    } else if ((ev.eventType === "party_merged" || ev.eventType === "party_absorbed") && ev.fromNames.length >= 1 && ev.toNames.length === 1) {
      const singular = ev.fromNames.length === 1;
      const from = ev.fromNames.join(" + ");
      const to = ev.toNames[0]!;
      const distractors = pickDistractors(partyPool, blocked, 3, rng);
      if (!distractors) continue;
      const promptTpl = singular ? T.qPartyAbsorbed : T.qPartyMerged;
      const explainTpl = singular ? T.ePartyAbsorbed : T.ePartyMerged;
      const q = finalizeQuestion(
        {
          id: `party-${ev.id}`,
          category: "parties",
          tier: 2,
          topicKey: `party-${ev.id}`,
          prompt: { ro: fill(promptTpl.ro, { from, year }), en: fill(promptTpl.en, { from, year }) },
          answer: sameText(to),
          distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
          clue: { ro: fill(T.cPartyMerged.ro, { date: dateRo }), en: fill(T.cPartyMerged.en, { date: dateEn }) },
          explanation: { ro: fill(explainTpl.ro, { year, from, to }), en: fill(explainTpl.en, { year, from, to }) },
          source: localizedSource(T.sourceParties, ev.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    } else if (ev.eventType === "party_split" && ev.fromNames.length === 1 && ev.toNames.length === 1) {
      const from = ev.fromNames[0]!;
      const to = ev.toNames[0]!;
      const distractors = pickDistractors(partyPool, blocked, 3, rng);
      if (!distractors) continue;
      const q = finalizeQuestion(
        {
          id: `party-${ev.id}`,
          category: "parties",
          tier: 3,
          topicKey: `party-${ev.id}`,
          prompt: { ro: fill(T.qPartySplit.ro, { from, year }), en: fill(T.qPartySplit.en, { from, year }) },
          answer: sameText(to),
          distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
          clue: { ro: fill(T.cPartySplit.ro, { date: dateRo }), en: fill(T.cPartySplit.en, { date: dateEn }) },
          explanation: { ro: fill(T.ePartySplit.ro, { year, from, to }), en: fill(T.ePartySplit.en, { year, from, to }) },
          source: localizedSource(T.sourceParties, ev.pageUrl),
        },
        rng,
      );
      if (q) out.push(q);
    }
  }

  return out;
}

function buildBudgetQuestions(data: MilionarData, rng: () => number): MilionarQuestion[] {
  const out: MilionarQuestion[] = [];
  const years = [...data.budgetYears].sort((a, b) => a.year - b.year);
  for (const entry of years) {
    if (entry.topMinistries.length < 4) continue;
    const sorted = [...entry.topMinistries].sort((a, b) => b.creditsMillionLei - a.creditsMillionLei || foldKey(a.name).localeCompare(foldKey(b.name)));
    const first = sorted[0]!;
    const second = sorted[1]!;
    if (first.creditsMillionLei < second.creditsMillionLei * 1.1) continue;

    const distractors = pickDistractors(
      sorted.slice(1).map((m) => m.name),
      [first.name],
      3,
      rng,
    );
    if (!distractors) continue;

    const billions = Math.floor(first.creditsMillionLei / 1000);
    const exactBillionsRo = (first.creditsMillionLei / 1000).toFixed(1).replace(".", ",");
    const exactBillionsEn = (first.creditsMillionLei / 1000).toFixed(1);

    const q = finalizeQuestion(
      {
        id: `budget-top-${entry.year}`,
        category: "budget",
        tier: 3,
        topicKey: `budget-top-${entry.year}`,
        prompt: {
          ro: fill(T.qBudgetTop.ro, { year: entry.year }),
          en: fill(T.qBudgetTop.en, { year: entry.year }),
        },
        answer: sameText(first.name),
        distractors: [sameText(distractors[0]!), sameText(distractors[1]!), sameText(distractors[2]!)],
        clue: {
          ro: fill(T.cBudgetTop.ro, { year: entry.year, billions }),
          en: fill(T.cBudgetTop.en, { year: entry.year, billions }),
        },
        explanation: {
          ro: fill(T.eBudgetTop.ro, { year: entry.year, ministry: first.name, billions: exactBillionsRo }),
          en: fill(T.eBudgetTop.en, { year: entry.year, ministry: first.name, billions: exactBillionsEn }),
        },
        source: localizedSource(T.sourceBudget, entry.pageUrl),
      },
      rng,
    );
    if (q) out.push(q);
  }
  return out;
}

function validateExtraQuestion(q: MilionarQuestion): boolean {
  if (q.choices.length !== 4) return false;
  if (q.answerIndex < 0 || q.answerIndex > 3) return false;
  if (!q.prompt.ro.trim() || !q.prompt.en.trim()) return false;
  if (!q.clue.ro.trim() || !q.clue.en.trim()) return false;
  if (!q.explanation.ro.trim() || !q.explanation.en.trim()) return false;
  const roKeys = new Set(q.choices.map((c) => foldKey(c.ro)));
  const enKeys = new Set(q.choices.map((c) => foldKey(c.en)));
  if (roKeys.size !== 4 || enKeys.size !== 4 || roKeys.has("") || enKeys.has("")) return false;
  if (clueLeaksAnswer(q.clue, q.choices[q.answerIndex]!)) return false;
  return true;
}

/** Synthesizes the full, validated, deduplicated question pool from structured facts + optional `extraQuestions`. */
export function generateQuestionPool(data: MilionarData, seed: number): MilionarQuestion[] {
  const rng = mulberry32(seed);
  const generated = [
    ...buildPresidentQuestions(data, rng),
    ...buildGovernmentQuestions(data, rng),
    ...buildElectionQuestions(data, rng),
    ...buildMotionQuestions(data, rng),
    ...buildPartyEventQuestions(data, rng),
    ...buildBudgetQuestions(data, rng),
    ...(data.extraQuestions ?? []).filter(validateExtraQuestion),
  ];

  // Ensure unique question ids deterministically.
  const seenIds = new Set<string>();
  return generated.filter((q) => {
    if (seenIds.has(q.id)) return false;
    seenIds.add(q.id);
    return true;
  });
}
