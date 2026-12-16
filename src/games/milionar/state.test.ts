import { describe, expect, it } from "vitest";
import {
  RUNGS,
  advanceRung,
  buildRun,
  confirmChoice,
  initialRunState,
  pickChoice,
  safetyNetAmount,
  securedAmount,
  useClue,
  useFiftyFifty,
  useSwap,
  walkAway,
} from "./state";
import type { MilionarData, MilionarQuestion, QuestionTier } from "./types";

function makeQuestion(id: string, tier: QuestionTier, answerIndex: 0 | 1 | 2 | 3 = 1): MilionarQuestion {
  return {
    id,
    category: "extra",
    tier,
    topicKey: `topic-${id}`,
    prompt: { ro: `Întrebare ${id}?`, en: `Question ${id}?` },
    choices: [
      { ro: `A-${id}`, en: `A-${id}` },
      { ro: `B-${id}`, en: `B-${id}` },
      { ro: `C-${id}`, en: `C-${id}` },
      { ro: `D-${id}`, en: `D-${id}` },
    ],
    answerIndex,
    clue: { ro: `Indiciu pentru ${id}.`, en: `Clue for ${id}.` },
    explanation: { ro: `Explicație pentru ${id}.`, en: `Explanation for ${id}.` },
    source: { label: "CumVoteaza", url: "https://cumvoteaza.ncmihai.dev/ro" },
  };
}

function makeFixture(t1 = 5, t2 = 5, t3 = 5): MilionarData {
  const extraQuestions: MilionarQuestion[] = [
    ...Array.from({ length: t1 }, (_, i) => makeQuestion(`t1-${i}`, 1)),
    ...Array.from({ length: t2 }, (_, i) => makeQuestion(`t2-${i}`, 2)),
    ...Array.from({ length: t3 }, (_, i) => makeQuestion(`t3-${i}`, 3)),
  ];
  return {
    presidents: [],
    governments: [],
    motions: [],
    presidentialElections: [],
    parliamentaryElections: [],
    partyEvents: [],
    budgetYears: [],
    extraQuestions,
    sources: [],
  };
}

describe("milionar 10-rung state machine", () => {
  it("defines 10 rungs with safety nets at 3 (5,000) and 7 (100,000) and top at 1,000,000", () => {
    expect(RUNGS).toHaveLength(10);
    expect(RUNGS[0]).toMatchObject({ step: 1, amount: 500, tier: 1, safe: false });
    expect(RUNGS[2]).toMatchObject({ step: 3, amount: 5000, tier: 1, safe: true });
    expect(RUNGS[6]).toMatchObject({ step: 7, amount: 100000, tier: 2, safe: true });
    expect(RUNGS[9]).toMatchObject({ step: 10, amount: 1000000, tier: 3, safe: true });
    expect(securedAmount(0)).toBe(0);
    expect(securedAmount(3)).toBe(5000);
    expect(safetyNetAmount(2)).toBe(0);
    expect(safetyNetAmount(3)).toBe(5000);
    expect(safetyNetAmount(7)).toBe(100000);
  });

  it("builds a stratified 10-question run with unique topicKeys and reserves, borrows when short, and returns null under 10", () => {
    const plan = buildRun(makeFixture(5, 5, 5), 42);
    expect(plan).not.toBeNull();
    expect(plan!.questions).toHaveLength(10);
    expect(plan!.questions.slice(0, 3).every((q) => q.tier === 1)).toBe(true);
    expect(plan!.questions.slice(3, 7).every((q) => q.tier === 2)).toBe(true);
    expect(plan!.questions.slice(7, 10).every((q) => q.tier === 3)).toBe(true);
    const allTopics = [
      ...plan!.questions.map((q) => q.topicKey),
      ...[plan!.reserves[1], plan!.reserves[2], plan!.reserves[3]].filter(Boolean).map((q) => q!.topicKey),
    ];
    expect(new Set(allTopics).size).toBe(allTopics.length);

    // Borrowing across tiers when tier 3 has only 1 item
    const borrowed = buildRun(makeFixture(6, 6, 1), 42);
    expect(borrowed).not.toBeNull();
    expect(borrowed!.questions).toHaveLength(10);

    // Too few total unique questions -> null
    expect(buildRun(makeFixture(3, 3, 3), 42)).toBeNull();
    expect(initialRunState(makeFixture(2, 2, 2), 42).status).toBe("insufficient");
  });

  it("plays a full 10-rung exact run to 1,000,000 lei", () => {
    let state = initialRunState(makeFixture(), 11);
    expect(state.status).toBe("asking");

    for (let i = 0; i < 10; i += 1) {
      const q = state.plan!.questions[state.rungIndex]!;
      state = pickChoice(state, q.answerIndex);
      expect(state.picked).toBe(q.answerIndex);
      state = confirmChoice(state);
      expect(state.status).toBe("revealed");
      expect(state.history[i]?.matched).toBe(true);
      if (i < 9) {
        state = advanceRung(state);
        expect(state.status).toBe("asking");
        expect(state.rungIndex).toBe(i + 1);
        expect(state.picked).toBeNull();
      } else {
        expect(state.outcome).toBe("completed");
        expect(state.finalAmount).toBe(1000000);
        state = advanceRung(state);
        expect(state.status).toBe("finished");
      }
    }
  });

  it("drops back to the last passed safety net on mismatch (0, 5000, 100000)", () => {
    const failAt = (targetRung: number) => {
      let state = initialRunState(makeFixture(), 7);
      for (let i = 0; i < targetRung; i += 1) {
        const q = state.plan!.questions[i]!;
        state = advanceRung(confirmChoice(pickChoice(state, q.answerIndex)));
      }
      const cur = state.plan!.questions[targetRung]!;
      const wrong = (cur.answerIndex + 1) % 4;
      state = confirmChoice(pickChoice(state, wrong));
      return state;
    };

    const atRung2 = failAt(1);
    expect(atRung2.outcome).toBe("stopped-mismatch");
    expect(atRung2.finalAmount).toBe(0);

    const atRung5 = failAt(4);
    expect(atRung5.outcome).toBe("stopped-mismatch");
    expect(atRung5.finalAmount).toBe(5000);

    const atRung9 = failAt(8);
    expect(atRung9.outcome).toBe("stopped-mismatch");
    expect(atRung9.finalAmount).toBe(100000);
  });

  it("forbids walking away on rung 1 and secures the previous rung amount afterwards", () => {
    let state = initialRunState(makeFixture(), 5);
    expect(walkAway(state)).toBe(state);

    // Clear rungs 1..5 (amount 25,000), then stop on rung 6
    for (let i = 0; i < 5; i += 1) {
      const q = state.plan!.questions[i]!;
      state = advanceRung(confirmChoice(pickChoice(state, q.answerIndex)));
    }
    state = walkAway(state);
    expect(state.status).toBe("revealed");
    expect(state.outcome).toBe("walked-away");
    expect(state.finalAmount).toBe(25000);
    expect(state.history.at(-1)?.walkedAway).toBe(true);
    state = advanceRung(state);
    expect(state.status).toBe("finished");
  });

  it("enforces 50:50 (clearing eliminated pick per Review Focus #3), clue, and swap lifelines once each", () => {
    let state = initialRunState(makeFixture(), 21);
    const q0 = state.plan!.questions[0]!;

    // Pre-pick a wrong index that 50:50 will eliminate (try each wrong index until we observe elimination).
    const probe = useFiftyFifty(state);
    expect(probe.eliminated).toHaveLength(2);
    expect(probe.eliminated).not.toContain(q0.answerIndex);
    const eliminatedIdx = probe.eliminated[0]!;

    // Pick that exact index BEFORE triggering 50:50 -> picked MUST clear to null!
    let withPick = pickChoice(state, eliminatedIdx);
    expect(withPick.picked).toBe(eliminatedIdx);
    withPick = useFiftyFifty(withPick);
    expect(withPick.picked).toBeNull();
    expect(withPick.lifelines.fiftyFifty).toBe(false);
    // Eliminated choice cannot be picked again, and 50:50 cannot fire twice.
    expect(pickChoice(withPick, eliminatedIdx).picked).toBeNull();
    expect(useFiftyFifty(withPick)).toBe(withPick);

    // Clue lifeline
    let withClue = useClue(withPick);
    expect(withClue.clueOpen).toBe(true);
    expect(withClue.lifelines.clue).toBe(false);
    expect(useClue(withClue)).toBe(withClue);

    // Swap lifeline replaces the question and clears picked/eliminated/clueOpen
    withClue = pickChoice(withClue, q0.answerIndex);
    const swapped = useSwap(withClue);
    expect(swapped.lifelines.swap).toBe(false);
    expect(swapped.plan!.questions[0]!.id).not.toBe(q0.id);
    expect(swapped.picked).toBeNull();
    expect(swapped.eliminated).toEqual([]);
    expect(swapped.clueOpen).toBe(false);
    expect(useSwap(swapped)).toBe(swapped);
  });
});
