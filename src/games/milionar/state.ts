import { generateQuestionPool, mulberry32 } from "./questions";
import type { MilionarData, MilionarQuestion, QuestionCategory, QuestionTier } from "./types";

export interface Rung {
  step: number;
  amount: number;
  tier: QuestionTier;
  safe: boolean;
}

export const RUNGS: readonly Rung[] = [
  { step: 1, amount: 500, tier: 1, safe: false },
  { step: 2, amount: 2000, tier: 1, safe: false },
  { step: 3, amount: 5000, tier: 1, safe: true },
  { step: 4, amount: 10000, tier: 2, safe: false },
  { step: 5, amount: 25000, tier: 2, safe: false },
  { step: 6, amount: 50000, tier: 2, safe: false },
  { step: 7, amount: 100000, tier: 2, safe: true },
  { step: 8, amount: 250000, tier: 3, safe: false },
  { step: 9, amount: 500000, tier: 3, safe: false },
  { step: 10, amount: 1000000, tier: 3, safe: true },
] as const;

export interface RunPlan {
  questions: MilionarQuestion[];
  reserves: Record<QuestionTier, MilionarQuestion | null>;
}

export type RunOutcome = "completed" | "walked-away" | "stopped-mismatch";

export interface HistoryEntry {
  question: MilionarQuestion;
  picked: number | null;
  matched: boolean;
  walkedAway: boolean;
  amountAfter: number;
}

export interface RunState {
  status: "insufficient" | "asking" | "revealed" | "finished";
  seed: number;
  plan: RunPlan | null;
  rungIndex: number;
  picked: number | null;
  eliminated: number[];
  clueOpen: boolean;
  lifelines: {
    fiftyFifty: boolean;
    clue: boolean;
    swap: boolean;
  };
  history: HistoryEntry[];
  finalAmount: number;
  outcome: RunOutcome | null;
}

function shuffleWith<TItem>(items: readonly TItem[], rng: () => number): TItem[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Interleaves shuffled items across categories so a run mixes presidents, governments, elections, motions, parties and budgets. */
function spreadCategories(items: readonly MilionarQuestion[], rng: () => number): MilionarQuestion[] {
  const buckets = new Map<QuestionCategory, MilionarQuestion[]>();
  for (const item of shuffleWith(items, rng)) {
    const list = buckets.get(item.category) ?? [];
    list.push(item);
    buckets.set(item.category, list);
  }
  const keys = shuffleWith([...buckets.keys()].sort(), rng);
  const out: MilionarQuestion[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const key of keys) {
      const next = buckets.get(key)?.shift();
      if (next) {
        out.push(next);
        added = true;
      }
    }
  }
  return out;
}

const TIER_QUOTAS: Record<QuestionTier, number> = { 1: 3, 2: 4, 3: 3 };
const TIER_FALLBACK_ORDER: Record<QuestionTier, readonly QuestionTier[]> = {
  1: [1, 2, 3],
  2: [2, 1, 3],
  3: [3, 2, 1],
};

/**
 * Selects 10 unique-topic questions stratified by difficulty (3 Tier 1, 4 Tier 2, 3 Tier 3)
 * plus up to 1 unique-topic reserve per tier for "Schimbă întrebarea".
 * Returns null if the dataset yields fewer than 10 unique-topic questions.
 */
export function buildRun(data: MilionarData, seed: number): RunPlan | null {
  const pool = generateQuestionPool(data, seed);
  const rng = mulberry32((seed ^ 0x9e3779b9) >>> 0);

  const byTier: Record<QuestionTier, MilionarQuestion[]> = {
    1: spreadCategories(pool.filter((q) => q.tier === 1), rng),
    2: spreadCategories(pool.filter((q) => q.tier === 2), rng),
    3: spreadCategories(pool.filter((q) => q.tier === 3), rng),
  };

  const usedTopics = new Set<string>();
  const takeOne = (preferred: readonly QuestionTier[]): MilionarQuestion | null => {
    for (const tier of preferred) {
      const list = byTier[tier];
      const idx = list.findIndex((q) => !usedTopics.has(q.topicKey));
      if (idx !== -1) {
        const [picked] = list.splice(idx, 1);
        usedTopics.add(picked!.topicKey);
        return picked!;
      }
    }
    return null;
  };

  const mainByTier: Record<QuestionTier, MilionarQuestion[]> = { 1: [], 2: [], 3: [] };
  for (const tier of [1, 2, 3] as const) {
    for (let i = 0; i < TIER_QUOTAS[tier]; i += 1) {
      const q = takeOne([tier]);
      if (q) mainByTier[tier].push(q);
    }
  }
  // Fill any short tier from adjacent tiers so small fixtures with >= 10 unique topics still work cleanly.
  for (const tier of [1, 2, 3] as const) {
    while (mainByTier[tier].length < TIER_QUOTAS[tier]) {
      const q = takeOne(TIER_FALLBACK_ORDER[tier]);
      if (!q) return null;
      mainByTier[tier].push(q);
    }
  }

  const questions = [...mainByTier[1], ...mainByTier[2], ...mainByTier[3]];
  if (questions.length < RUNGS.length) return null;

  const reserves: Record<QuestionTier, MilionarQuestion | null> = {
    1: takeOne([1]) ?? takeOne([2, 3]),
    2: takeOne([2]) ?? takeOne([1, 3]),
    3: takeOne([3]) ?? takeOne([2, 1]),
  };

  return { questions, reserves };
}

/** Amount secured by all rungs cleared strictly before `rungIndex` (0 on rung 1). */
export function securedAmount(rungIndex: number): number {
  if (rungIndex <= 0) return 0;
  return RUNGS[Math.min(rungIndex, RUNGS.length) - 1]!.amount;
}

/** Last safety-net amount passed strictly before `rungIndex` (0, 5000, or 100000). */
export function safetyNetAmount(rungIndex: number): number {
  let safe = 0;
  const limit = Math.min(rungIndex, RUNGS.length);
  for (let i = 0; i < limit; i += 1) {
    const rung = RUNGS[i]!;
    if (rung.safe) safe = rung.amount;
  }
  return safe;
}

export function initialRunState(data: MilionarData, seed: number): RunState {
  const plan = buildRun(data, seed);
  return {
    status: plan ? "asking" : "insufficient",
    seed,
    plan,
    rungIndex: 0,
    picked: null,
    eliminated: [],
    clueOpen: false,
    lifelines: { fiftyFifty: true, clue: true, swap: true },
    history: [],
    finalAmount: 0,
    outcome: null,
  };
}

export function pickChoice(state: RunState, index: number): RunState {
  if (state.status !== "asking") return state;
  if (index < 0 || index > 3 || state.eliminated.includes(index)) return state;
  return state.picked === index ? state : { ...state, picked: index };
}

export function confirmChoice(state: RunState): RunState {
  if (state.status !== "asking" || !state.plan || state.picked === null) return state;
  const question = state.plan.questions[state.rungIndex];
  const rung = RUNGS[state.rungIndex];
  if (!question || !rung) return state;

  const matched = state.picked === question.answerIndex;
  const isTop = state.rungIndex === RUNGS.length - 1;
  const amountAfter = matched ? rung.amount : safetyNetAmount(state.rungIndex);
  const outcome: RunOutcome | null = matched ? (isTop ? "completed" : null) : "stopped-mismatch";

  return {
    ...state,
    status: "revealed",
    history: [...state.history, { question, picked: state.picked, matched, walkedAway: false, amountAfter }],
    finalAmount: outcome ? amountAfter : state.finalAmount,
    outcome,
  };
}

export function walkAway(state: RunState): RunState {
  if (state.status !== "asking" || !state.plan || state.rungIndex === 0) return state;
  const question = state.plan.questions[state.rungIndex];
  if (!question) return state;
  const kept = securedAmount(state.rungIndex);
  return {
    ...state,
    status: "revealed",
    picked: null,
    history: [...state.history, { question, picked: null, matched: false, walkedAway: true, amountAfter: kept }],
    finalAmount: kept,
    outcome: "walked-away",
  };
}

export function advanceRung(state: RunState): RunState {
  if (state.status !== "revealed" || !state.plan) return state;
  if (state.outcome !== null || state.rungIndex >= RUNGS.length - 1) {
    return { ...state, status: "finished" };
  }
  return {
    ...state,
    status: "asking",
    rungIndex: state.rungIndex + 1,
    picked: null,
    eliminated: [],
    clueOpen: false,
  };
}

export function useFiftyFifty(state: RunState): RunState {
  if (state.status !== "asking" || !state.plan || !state.lifelines.fiftyFifty) return state;
  const question = state.plan.questions[state.rungIndex];
  if (!question) return state;

  const wrongs = [0, 1, 2, 3].filter((idx) => idx !== question.answerIndex);
  const rng = mulberry32(((state.seed + 1) * 2654435761 + state.rungIndex * 97) >>> 0);
  const cut = shuffleWith(wrongs, rng).slice(0, 2).sort((a, b) => a - b);
  const clearedPick = state.picked !== null && cut.includes(state.picked) ? null : state.picked;

  return {
    ...state,
    eliminated: cut,
    picked: clearedPick,
    lifelines: { ...state.lifelines, fiftyFifty: false },
  };
}

export function useClue(state: RunState): RunState {
  if (state.status !== "asking" || !state.plan || !state.lifelines.clue) return state;
  return {
    ...state,
    clueOpen: true,
    lifelines: { ...state.lifelines, clue: false },
  };
}

export function useSwap(state: RunState): RunState {
  if (state.status !== "asking" || !state.plan || !state.lifelines.swap) return state;
  const rung = RUNGS[state.rungIndex];
  if (!rung) return state;
  const reserve = state.plan.reserves[rung.tier];
  if (!reserve) return state;

  const nextQuestions = [...state.plan.questions];
  nextQuestions[state.rungIndex] = reserve;
  return {
    ...state,
    plan: {
      questions: nextQuestions,
      reserves: { ...state.plan.reserves, [rung.tier]: null },
    },
    picked: null,
    eliminated: [],
    clueOpen: false,
    lifelines: { ...state.lifelines, swap: false },
  };
}
