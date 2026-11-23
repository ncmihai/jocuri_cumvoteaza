import { describe, expect, it } from "vitest";
import {
  autoAssign,
  dhondt,
  investitureOutcome,
  majorityOf,
  seatsFromShares,
  shareMinistries,
  sortParties,
  thresholdFor,
} from "./logic";

describe("majorityOf", () => {
  it("is floor(total / 2) + 1", () => {
    expect(majorityOf(465)).toBe(233);
    expect(majorityOf(331)).toBe(166);
    expect(majorityOf(134)).toBe(68);
  });
});

describe("dhondt", () => {
  it("allocates by highest quotient", () => {
    expect(dhondt({ A: 100, B: 80, C: 30 }, 7)).toEqual({ A: 3, B: 3, C: 1 });
  });

  it("is order-independent", () => {
    expect(dhondt({ C: 30, B: 80, A: 100 }, 7)).toEqual({ A: 3, B: 3, C: 1 });
    expect(dhondt({ b: 10, a: 10 }, 1)).toEqual({ a: 1, b: 0 });
    expect(dhondt({ a: 10, b: 10 }, 1)).toEqual({ a: 1, b: 0 });
  });

  it("breaks a quotient tie for the higher original weight, then for the id", () => {
    // After A's first seat: A 2/2 = 1 against B 1/1 = 1; A has the higher weight.
    expect(dhondt({ B: 1, A: 2 }, 2)).toEqual({ A: 2, B: 0 });
    expect(dhondt({ B: 1, A: 2 }, 3)).toEqual({ A: 2, B: 1 });
    // y takes seat 1 (6); then y 6/2 = 3 ties x 3/1 = 3 and y has the higher weight.
    expect(dhondt({ x: 3, y: 6 }, 2)).toEqual({ x: 0, y: 2 });
    // Equal weights and equal quotients: id ascending, whatever the arrival order.
    expect(dhondt({ c: 5, a: 5, b: 5 }, 2)).toEqual({ a: 1, b: 1, c: 0 });
    expect(dhondt({ a: 5, b: 5, c: 5 }, 2)).toEqual({ a: 1, b: 1, c: 0 });
  });

  it("does not let float noise decide a tie between exact quotients", () => {
    // 15.6 / 3 and 5.2 / 1 are the same quotient; 5.2 * 3 is 15.600000000000001
    // in floating point, so a strict comparison would hand the third seat to "small".
    expect(dhondt({ big: 15.6, small: 5.2 }, 3)).toEqual({ big: 3, small: 0 });
    expect(dhondt({ small: 5.2, big: 15.6 }, 3)).toEqual({ big: 3, small: 0 });
  });

  it("gives no seats, and does not throw, when every weight is zero", () => {
    expect(dhondt({ A: 0, B: 0 }, 5)).toEqual({ A: 0, B: 0 });
  });

  it("handles no parties and no seats", () => {
    expect(dhondt({}, 5)).toEqual({});
    expect(dhondt({ A: 10 }, 0)).toEqual({ A: 0 });
  });

  it("ignores zero-weight parties next to real ones", () => {
    expect(dhondt({ A: 10, Z: 0 }, 3)).toEqual({ A: 3, Z: 0 });
  });

  it("hands out exactly the requested number of seats", () => {
    const out = dhondt({ A: 41.7, B: 33.3, C: 12.1, D: 5.5 }, 331);
    expect(Object.values(out).reduce((a, b) => a + b, 0)).toBe(331);
  });
});

describe("thresholdFor", () => {
  it("rises with the number of alliance members and caps at 10", () => {
    expect(thresholdFor(1)).toBe(5);
    expect(thresholdFor(2)).toBe(8);
    expect(thresholdFor(3)).toBe(9);
    expect(thresholdFor(4)).toBe(10);
    expect(thresholdFor(6)).toBe(10);
  });
});

describe("seatsFromShares", () => {
  it("gives nothing to a list under its threshold", () => {
    const out = seatsFromShares(
      [
        { id: "A", share: 4.9, allianceMembers: 1 },
        { id: "B", share: 60, allianceMembers: 1 },
        { id: "C", share: 35.1, allianceMembers: 1 },
      ],
      100,
    );
    expect(out.A).toBe(0);
    expect((out.B ?? 0) + (out.C ?? 0)).toBe(100);
  });

  it("applies the alliance threshold", () => {
    const at = (share: number) =>
      seatsFromShares(
        [
          { id: "AL", share, allianceMembers: 2 },
          { id: "B", share: 50, allianceMembers: 1 },
        ],
        100,
      );
    expect(at(7.9).AL).toBe(0);
    expect(at(8.0).AL).toBeGreaterThan(0);
  });

  it('never gives seats to the "other" entry', () => {
    const out = seatsFromShares(
      [
        { id: "other", share: 30, allianceMembers: 1 },
        { id: "A", share: 50, allianceMembers: 1 },
      ],
      100,
    );
    expect(out.other).toBe(0);
    expect(out.A).toBe(100);
  });

  it("returns an entry for every list, zero included", () => {
    const out = seatsFromShares(
      [
        { id: "A", share: 70, allianceMembers: 1 },
        { id: "B", share: 2, allianceMembers: 1 },
      ],
      10,
    );
    expect(Object.keys(out).sort()).toEqual(["A", "B"]);
  });

  it("gives every seat to the one list that qualifies", () => {
    const out = seatsFromShares(
      [
        { id: "A", share: 6, allianceMembers: 1 },
        { id: "B", share: 4, allianceMembers: 1 },
      ],
      5,
    );
    expect(out).toEqual({ A: 5, B: 0 });
  });

  it("lets a single list at exactly the threshold qualify", () => {
    expect(seatsFromShares([{ id: "A", share: 5, allianceMembers: 1 }], 10)).toEqual({ A: 10 });
  });

  it("gives zero to everyone, and does not throw, when no list qualifies", () => {
    const out = seatsFromShares(
      [
        { id: "A", share: 4, allianceMembers: 1 },
        { id: "B", share: 7, allianceMembers: 2 },
        { id: "other", share: 80, allianceMembers: 1 },
      ],
      100,
    );
    expect(out).toEqual({ A: 0, B: 0, other: 0 });
    expect(seatsFromShares([], 100)).toEqual({});
  });

  it("does not depend on the order of the lists", () => {
    const lists = [
      { id: "a", share: 20, allianceMembers: 1 },
      { id: "b", share: 20, allianceMembers: 1 },
      { id: "c", share: 20, allianceMembers: 1 },
    ];
    const forward = seatsFromShares(lists, 4);
    const backward = seatsFromShares([...lists].reverse(), 4);
    expect(backward).toEqual(forward);
    expect(forward).toEqual({ a: 2, b: 1, c: 1 });
  });
});

describe("investitureOutcome", () => {
  const roles = { A: "coalition", B: "support", C: "opposition" } as const;

  it("reports a minority supported from outside", () => {
    expect(investitureOutcome({ A: 200, B: 40, C: 10 }, roles, 465)).toEqual({
      outcome: "minority-supported",
      coalition: 200,
      withSupport: 240,
      needed: 233,
    });
  });

  it("reports a majority when the coalition alone reaches it", () => {
    const r = investitureOutcome({ A: 233, B: 40, C: 10 }, roles, 465);
    expect(r.outcome).toBe("majority");
    expect(r.coalition).toBe(233);
    expect(r.withSupport).toBe(273);
  });

  it("fails when even with support the majority is out of reach", () => {
    const r = investitureOutcome({ A: 100, B: 40, C: 10 }, roles, 465);
    expect(r.outcome).toBe("fails");
    expect(r.withSupport).toBe(140);
  });

  it("fails for a coalition of zero seats, even with support", () => {
    const r = investitureOutcome({ A: 0, B: 300, C: 10 }, roles, 465);
    expect(r.outcome).toBe("fails");
    expect(r.coalition).toBe(0);
  });

  it("treats a party without a role as opposition", () => {
    const r = investitureOutcome({ A: 240, Z: 50 }, { A: "coalition" }, 465);
    expect(r).toEqual({ outcome: "majority", coalition: 240, withSupport: 240, needed: 233 });
  });
});

describe("shareMinistries", () => {
  it("returns an empty map for an empty coalition", () => {
    expect(shareMinistries({}, 18)).toEqual({});
  });

  it("gives zero ministries, and does not throw, to a coalition of zero seats", () => {
    expect(shareMinistries({ A: 0, B: 0 }, 18)).toEqual({ A: 0, B: 0 });
  });

  it("is D'Hondt over the coalition seats", () => {
    expect(shareMinistries({ A: 150, B: 90 }, 16)).toEqual(dhondt({ A: 150, B: 90 }, 16));
  });
});

describe("autoAssign", () => {
  it("walks the D'Hondt sequence; a tie goes to the higher original weight", () => {
    expect(autoAssign(["m1", "m2", "m3"], { A: 2, B: 1 })).toEqual({
      m1: "A",
      m2: "A",
      m3: "B",
    });
  });

  it("agrees with shareMinistries on the totals", () => {
    const ids = Array.from({ length: 16 }, (_, i) => `m${i + 1}`);
    const seats = { A: 150, B: 90, C: 40 };
    const assigned = autoAssign(ids, seats);
    const counts: Record<string, number> = { A: 0, B: 0, C: 0 };
    for (const party of Object.values(assigned)) counts[party] = (counts[party] ?? 0) + 1;
    expect(counts).toEqual(shareMinistries(seats, 16));
  });

  it("does not depend on the order the parties arrive in", () => {
    const ids = ["m1", "m2", "m3", "m4", "m5"];
    expect(autoAssign(ids, { C: 3, A: 3, B: 3 })).toEqual(autoAssign(ids, { A: 3, B: 3, C: 3 }));
  });

  it("assigns nothing, and does not throw, with no seats or no ministries", () => {
    expect(autoAssign(["m1", "m2"], {})).toEqual({});
    expect(autoAssign(["m1", "m2"], { A: 0 })).toEqual({});
    expect(autoAssign([], { A: 5 })).toEqual({});
  });
});

describe("sortParties", () => {
  const seats: Record<string, number> = { a: 10, b: 30, c: 30, d: 30, e: 5 };
  const seatsOf = (p: { id: string }) => seats[p.id] ?? 0;

  it("orders by seats descending, then by shortName", () => {
    const sorted = sortParties(
      [
        { id: "a", shortName: "AAA" },
        { id: "c", shortName: "MMM" },
        { id: "b", shortName: "BBB" },
        { id: "e", shortName: "EEE" },
      ],
      seatsOf,
    );
    expect(sorted.map((p) => p.id)).toEqual(["b", "c", "a", "e"]);
  });

  it('uses Romanian collation: "Ș" sorts after "S"', () => {
    const sorted = sortParties(
      [
        { id: "b", shortName: "ȘX" },
        { id: "c", shortName: "T" },
        { id: "d", shortName: "SY" },
      ],
      seatsOf,
    );
    expect(sorted.map((p) => p.shortName)).toEqual(["SY", "ȘX", "T"]);
  });

  it("breaks a tie on seats and shortName by id ascending, whatever the input order", () => {
    const equal = () => 7;
    const a = { id: "a", shortName: "X" };
    const b = { id: "b", shortName: "X" };
    expect(sortParties([a, b], equal).map((p) => p.id)).toEqual(["a", "b"]);
    expect(sortParties([b, a], equal).map((p) => p.id)).toEqual(["a", "b"]);
  });

  it("does not mutate its input", () => {
    const input = [
      { id: "e", shortName: "E" },
      { id: "b", shortName: "B" },
    ];
    const copy = [...input];
    sortParties(input, seatsOf);
    expect(input).toEqual(copy);
  });
});
