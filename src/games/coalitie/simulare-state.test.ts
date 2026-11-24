import { describe, expect, it } from "vitest";
import { simulareFixture as data } from "./__fixtures__/simulare";
import { seatsFromShares } from "./logic";
import {
  MINORITIES_ID,
  addNewParty,
  chamberPools,
  initialState,
  listSeats,
  maxShare,
  maxTypedSeats,
  remainingShare,
  resetToReal,
  setAlliance,
  setRole,
  setShare,
  setTypedSeats,
  simulate,
} from "./simulare-state";

const rows = (state: ReturnType<typeof initialState>) =>
  Object.entries(state.lists).map(([id, list]) => ({ id, share: list.share, allianceMembers: list.allianceMembers }));

describe("initialState", () => {
  it("starts from the data: shares, one party per list, nobody in the coalition, no approximation", () => {
    const state = initialState(data);
    expect(Object.keys(state.lists).sort()).toEqual(["l1", "l2", "l3", "l4", "other"]);
    expect(state.lists.l1).toEqual({ share: 40, allianceMembers: 1, role: "opposition" });
    expect(state.added).toEqual([]);
    expect(state.minorityRole).toBe("opposition");
    expect(state.approximated).toBe(false);
  });

  it("keeps an alliance count from the data and holds it between 1 and 6", () => {
    const wide = { ...data, lists: data.lists.map((l) => (l.id === "l2" ? { ...l, allianceMembers: 9 } : l.id === "l3" ? { ...l, allianceMembers: 3 } : l)) };
    const state = initialState(wide);
    expect(state.lists.l2!.allianceMembers).toBe(6);
    expect(state.lists.l3!.allianceMembers).toBe(3);
  });
});

describe("seats", () => {
  it("are the real seats until something moves", () => {
    const seats = listSeats(initialState(data), data);
    expect(seats.l1).toEqual({ deputies: 130, senate: 57 });
    expect(seats.l4).toEqual({ deputies: 20, senate: 9 });
    expect(seats.other).toEqual({ deputies: 0, senate: 0 });
  });

  it("share a pool of seatsTotal.deputies - minoritySeats in the Chamber and seatsTotal.senate in the Senate", () => {
    expect(chamberPools(data)).toEqual({ deputies: 313, senate: 136 });
    expect(chamberPools({ ...data, minoritySeats: 999 }).deputies).toBe(0);
  });

  it("come from seatsFromShares for each chamber once a share moves", () => {
    const state = setShare(initialState(data), "l1", 35);
    expect(state.approximated).toBe(true);
    const seats = listSeats(state, data);
    const deputies = seatsFromShares(rows(state), 313);
    const senate = seatsFromShares(rows(state), 136);
    for (const id of ["l1", "l2", "l3", "l4", "other"]) {
      expect(seats[id], id).toEqual({ deputies: deputies[id], senate: senate[id] });
    }
    expect(seats.other).toEqual({ deputies: 0, senate: 0 });
  });

  it("drop to zero for a list under its threshold when the alliance count rises (l4 at 6%, two parties, threshold 8)", () => {
    const before = setShare(initialState(data), "l1", 40.1);
    expect(listSeats(before, data).l4!.deputies).toBeGreaterThan(0);
    const state = setAlliance(initialState(data), "l4", 2);
    expect(state.approximated).toBe(true);
    expect(listSeats(state, data).l4).toEqual({ deputies: 0, senate: 0 });
  });

  it("let a typed value replace that list's seats in that chamber and leave the rest to the others", () => {
    const moved = setShare(initialState(data), "l1", 35);
    const computed = listSeats(moved, data);
    const typed = setTypedSeats(moved, data, "l2", "senate", 7);
    const seats = listSeats(typed, data);
    expect(seats.l2).toEqual({ deputies: computed.l2!.deputies, senate: 7 });
    // the Chamber has no typed seat, so it is untouched
    for (const id of ["l1", "l3", "l4"]) expect(seats[id]!.deputies, id).toBe(computed[id]!.deputies);
    // the Senate: l2 keeps 7 and the other lists share the other 129
    const others = seatsFromShares(
      rows(typed).filter((r) => r.id !== "l2"),
      129,
    );
    for (const id of ["l1", "l3", "l4"]) expect(seats[id]!.senate, id).toBe(others[id]);
  });
});

describe("typed seats and a later recalculation", () => {
  const sum = (seats: ReturnType<typeof listSeats>, chamber: "deputies" | "senate") =>
    Object.values(seats).reduce((total, held) => total + held[chamber], 0);

  it("keep their value when a share moves, and the others share only what is left (130 typed for l1)", () => {
    const typed = setTypedSeats(initialState(data), data, "l1", "deputies", 130);
    const state = setShare(typed, "l2", 25);
    const seats = listSeats(state, data);
    expect(seats.l1!.deputies).toBe(130);
    expect(sum(seats, "deputies")).toBeLessThanOrEqual(313);
    const rest = seatsFromShares(
      rows(state).filter((r) => r.id !== "l1"),
      313 - 130,
    );
    for (const id of ["l2", "l3", "l4", "other"]) expect(seats[id]!.deputies, id).toBe(rest[id]);
    expect(simulate(state, data).given.deputies).toBe(313);
  });

  it("keep their value when an alliance count moves", () => {
    const typed = setTypedSeats(initialState(data), data, "l1", "deputies", 130);
    const state = setAlliance(typed, "l4", 2);
    const seats = listSeats(state, data);
    expect(seats.l1!.deputies).toBe(130);
    expect(seats.l4).toEqual({ deputies: 0, senate: 0 });
    expect(sum(seats, "deputies")).toBeLessThanOrEqual(313);
  });

  it("can be larger than the computed seats, and the pool still holds after the next move", () => {
    let state = setShare(initialState(data), "l2", 25);
    state = setTypedSeats(state, data, "l1", "deputies", 250);
    expect(listSeats(state, data).l1!.deputies).toBe(250);
    for (const [id, share] of [["l3", 10], ["l4", 0], ["l2", 5]] as const) {
      state = setShare(state, id, share);
      const seats = listSeats(state, data);
      expect(seats.l1!.deputies).toBe(250);
      expect(sum(seats, "deputies"), id).toBeLessThanOrEqual(313);
    }
  });

  it("are served first, in a fixed order, when they alone ask for more than the pool", () => {
    const base = setShare(initialState(data), "l3", 19);
    const crafted = {
      ...base,
      lists: {
        ...base.lists,
        l2: { ...base.lists.l2!, seatsTyped: { deputies: 200 } },
        l1: { ...base.lists.l1!, seatsTyped: { deputies: 300 } },
      },
    };
    const seats = listSeats(crafted, data);
    expect(seats.l1!.deputies).toBe(300);
    expect(seats.l2!.deputies).toBe(13);
    expect(seats.l3!.deputies).toBe(0);
    expect(sum(seats, "deputies")).toBe(313);
    // the same state with the keys in another order gives the same seats
    const reversed = { ...crafted, lists: Object.fromEntries(Object.entries(crafted.lists).reverse()) };
    expect(listSeats(reversed, data)).toEqual(seats);
  });

  it("pin one chamber and leave the other chamber to the shares", () => {
    const state = setShare(setTypedSeats(initialState(data), data, "l1", "senate", 30), "l2", 25);
    const seats = listSeats(state, data);
    expect(seats.l1!.senate).toBe(30);
    expect(sum(seats, "senate")).toBe(136);
    expect(seats.l1!.deputies).toBe(seatsFromShares(rows(state), 313).l1);
  });

  it("stop at the pool less the other typed lists once the seats are computed, and at the other lists' seats before", () => {
    const moved = setShare(initialState(data), "l2", 25);
    expect(maxTypedSeats(moved, data, "l1", "deputies")).toBe(313);
    const typed = setTypedSeats(moved, data, "l2", "deputies", 100);
    expect(maxTypedSeats(typed, data, "l1", "deputies")).toBe(213);
    expect(listSeats(setTypedSeats(typed, data, "l1", "deputies", 999), data).l1!.deputies).toBe(213);
    // before any move the other lists keep their real seats
    expect(maxTypedSeats(initialState(data), data, "l1", "deputies")).toBe(130);
  });
});

describe("shares", () => {
  it("leave no room when they sum to 100, so a list cannot rise", () => {
    const state = initialState(data);
    expect(remainingShare(state)).toBe(0);
    expect(maxShare(state, "l1")).toBe(40);
    expect(setShare(state, "l1", 45)).toBe(state);
  });

  it("let a list take exactly what another list gave back, and stop there", () => {
    const freed = setShare(initialState(data), "l2", 25);
    expect(remainingShare(freed)).toBe(5);
    expect(maxShare(freed, "l1")).toBe(45);
    const raised = setShare(freed, "l1", 60);
    expect(raised.lists.l1!.share).toBe(45);
    expect(remainingShare(raised)).toBe(0);
  });

  it("never go below 0 or above 100, and ignore a value that is not a number", () => {
    const state = initialState(data);
    expect(setShare(state, "l4", -3).lists.l4!.share).toBe(0);
    expect(setShare(state, "l4", Number.NaN)).toBe(state);
    const alone = setShare(setShare(setShare(setShare(state, "l2", 0), "l3", 0), "l4", 0), "other", 0);
    expect(setShare(alone, "l1", 250).lists.l1!.share).toBe(100);
  });

  it("do not pick up float noise from repeated moves", () => {
    let state = initialState(data);
    for (const value of [39.9, 39.8, 39.7, 39.6]) state = setShare(state, "l1", value);
    expect(remainingShare(state)).toBe(0.4);
    expect(maxShare(state, "l1")).toBe(40);
  });

  it("do not count as a move when the value does not change", () => {
    const state = initialState(data);
    expect(setShare(state, "l1", 40)).toBe(state);
    expect(setShare(state, "nobody", 10)).toBe(state);
  });
});

describe("alliance counts", () => {
  it("stay between 1 and 6 and whole", () => {
    const state = initialState(data);
    expect(setAlliance(state, "l1", 0)).toBe(state);
    expect(setAlliance(state, "l1", 9).lists.l1!.allianceMembers).toBe(6);
    expect(setAlliance(state, "l1", 2.6).lists.l1!.allianceMembers).toBe(3);
    expect(setAlliance(state, "l1", Number.NaN)).toBe(state);
  });

  it("do not exist for the list of the rest", () => {
    const state = initialState(data);
    expect(setAlliance(state, "other", 3)).toBe(state);
  });
});

describe("typed seats", () => {
  it("stop at what the other lists leave of the pool", () => {
    const state = initialState(data);
    // 313 - (65 + 98 + 20) = 130 for l1 in the Chamber; 136 - (28 + 42 + 9) = 57 in the Senate
    expect(maxTypedSeats(state, data, "l1", "deputies")).toBe(130);
    expect(maxTypedSeats(state, data, "l1", "senate")).toBe(57);
    expect(listSeats(setTypedSeats(state, data, "l1", "deputies", 500), data).l1!.deputies).toBe(130);
    expect(listSeats(setTypedSeats(state, data, "l1", "deputies", -4), data).l1!.deputies).toBe(0);
  });

  it("do not switch to computed seats", () => {
    const state = setTypedSeats(initialState(data), data, "l1", "deputies", 100);
    expect(state.approximated).toBe(false);
    expect(listSeats(state, data).l2).toEqual({ deputies: 98, senate: 42 });
  });

  it("are refused for the list of the rest and for a value that is not a number", () => {
    const state = initialState(data);
    expect(setTypedSeats(state, data, "other", "deputies", 3)).toBe(state);
    expect(setTypedSeats(state, data, "l1", "senate", Number.NaN)).toBe(state);
  });
});

describe("new parties", () => {
  it("are A, B and C in that order, with no votes and no seats, and a fourth changes nothing", () => {
    let state = initialState(data);
    state = addNewParty(state);
    state = addNewParty(state);
    state = addNewParty(state);
    expect(state.added).toEqual(["new-a", "new-b", "new-c"]);
    expect(state.lists["new-b"]).toEqual({ share: 0, allianceMembers: 1, role: "opposition" });
    expect(listSeats(state, data)["new-a"]).toEqual({ deputies: 0, senate: 0 });
    expect(addNewParty(state)).toBe(state);
  });

  it("can take seats once they are given votes", () => {
    let state = addNewParty(setShare(initialState(data), "l1", 30));
    state = setShare(state, "new-a", 10);
    expect(listSeats(state, data)["new-a"]!.deputies).toBeGreaterThan(0);
  });
});

describe("resetToReal", () => {
  it("restores shares, alliances, typed seats and drops added parties, but keeps the roles", () => {
    let state = initialState(data);
    state = setRole(state, "l1", "coalition");
    state = setRole(state, MINORITIES_ID, "support");
    state = setShare(state, "l1", 30);
    state = setAlliance(state, "l4", 3);
    state = setTypedSeats(state, data, "l2", "deputies", 5);
    state = addNewParty(state);
    const back = resetToReal(state, data);
    expect(back.approximated).toBe(false);
    expect(back.added).toEqual([]);
    expect(back.lists["new-a"]).toBeUndefined();
    expect(back.lists.l1).toEqual({ share: 40, allianceMembers: 1, role: "coalition" });
    expect(back.lists.l4!.allianceMembers).toBe(1);
    expect(back.lists.l2!.seatsTyped).toBeUndefined();
    expect(back.minorityRole).toBe("support");
    expect(listSeats(back, data).l2).toEqual({ deputies: 98, senate: 42 });
  });
});

describe("a data set with no list of the rest, or no list at all", () => {
  const withoutOther = { ...data, lists: data.lists.filter((l) => l.id !== "other") };
  const empty = { ...data, lists: [] };

  it("starts, moves and goes back without the list of the rest", () => {
    const state = initialState(withoutOther);
    expect(Object.keys(state.lists).sort()).toEqual(["l1", "l2", "l3", "l4"]);
    expect(listSeats(state, withoutOther).l1).toEqual({ deputies: 130, senate: 57 });
    expect(remainingShare(state)).toBe(4);
    expect(maxShare(state, "l1")).toBe(44);
    const moved = setShare(state, "l1", 44);
    expect(moved.approximated).toBe(true);
    expect(simulate(moved, withoutOther).given).toEqual({ deputies: 313, senate: 136 });
    expect(setRole(state, "other", "coalition")).toBe(state);
    expect(setAlliance(state, "other", 3)).toBe(state);
    expect(setTypedSeats(state, withoutOther, "other", "deputies", 3)).toBe(state);
    expect(resetToReal(moved, withoutOther).approximated).toBe(false);
  });

  it("starts with no list: nothing to share, the outcome fails", () => {
    const state = initialState(empty);
    expect(state.lists).toEqual({});
    expect(remainingShare(state)).toBe(100);
    expect(maxShare(state, "l1")).toBe(0);
    const sim = simulate(state, empty);
    expect(sim.given).toEqual({ deputies: 0, senate: 0 });
    expect(sim.hasCoalition).toBe(false);
    expect(sim.outcome).toMatchObject({ coalition: 0, needed: 234, outcome: "fails" });
    const moved = simulate(setAlliance(setShare(state, "l1", 10), "l1", 2), empty);
    expect(moved.outcome.outcome).toBe("fails");
  });

  it("lets the minorities and a new party be used with no list at all", () => {
    let state = setRole(initialState(empty), MINORITIES_ID, "coalition");
    expect(simulate(state, empty).outcome).toMatchObject({ coalition: 17, outcome: "fails" });
    state = addNewParty(state);
    state = setShare(state, "new-a", 100);
    state = setRole(state, "new-a", "coalition");
    expect(listSeats(state, empty)["new-a"]).toEqual({ deputies: 313, senate: 136 });
    expect(simulate(state, empty).outcome.outcome).toBe("majority");
    expect(resetToReal(state, empty).lists).toEqual({});
  });
});

describe("simulate", () => {
  it("counts the minorities' block as fixed deputies with a role of its own", () => {
    const state = setRole(initialState(data), MINORITIES_ID, "coalition");
    const sim = simulate(state, data);
    expect(sim.seats[MINORITIES_ID]).toEqual({ deputies: 17, senate: 0 });
    expect(sim.coalition).toEqual({ deputies: 17, senate: 0 });
    expect(sim.total).toBe(466);
    expect(sim.outcome).toMatchObject({ coalition: 17, needed: 234, outcome: "fails" });
  });

  it("keeps the minorities' seats whatever the shares do", () => {
    const state = setShare(initialState(data), "l1", 20);
    expect(simulate(state, data).seats[MINORITIES_ID]).toEqual({ deputies: 17, senate: 0 });
  });

  it("gives a majority, a supported minority or a failure on the joint sitting of 466", () => {
    let state = initialState(data);
    expect(simulate(state, data).outcome.outcome).toBe("fails");
    state = setRole(state, "l1", "coalition");
    expect(simulate(state, data).outcome).toMatchObject({ coalition: 187, withSupport: 187, needed: 234, outcome: "fails" });
    state = setRole(state, "l2", "support");
    expect(simulate(state, data).outcome).toMatchObject({ coalition: 187, withSupport: 327, outcome: "minority-supported" });
    state = setRole(state, "l3", "coalition");
    expect(simulate(state, data).outcome).toMatchObject({ coalition: 280, outcome: "majority" });
  });

  it("fails for a coalition whose lists hold no seat", () => {
    let state = setRole(initialState(data), "l4", "coalition");
    state = setAlliance(state, "l4", 2);
    const sim = simulate(state, data);
    expect(sim.outcome).toMatchObject({ coalition: 0, outcome: "fails" });
  });

  it("reports the seats given against the pools", () => {
    const sim = simulate(initialState(data), data);
    expect(sim.given).toEqual({ deputies: 313, senate: 136 });
    expect(sim.pools).toEqual({ deputies: 313, senate: 136 });
    const approx = simulate(setShare(initialState(data), "l1", 35), data);
    expect(approx.given).toEqual({ deputies: 313, senate: 136 });
  });

  it("gives nobody a seat when no list reaches its threshold", () => {
    let state = initialState(data);
    // six parties in an alliance: threshold 10, and every list sits at 9
    for (const id of ["l1", "l2", "l3", "l4"]) state = setAlliance(state, id, 6);
    for (const id of ["l1", "l2", "l3", "l4"]) state = setShare(state, id, 9);
    const sim = simulate(state, data);
    expect(sim.given).toEqual({ deputies: 0, senate: 0 });
  });

  it("says whether some party or the minorities hold the support role", () => {
    let state = initialState(data);
    expect(simulate(state, data).hasSupport).toBe(false);
    state = setRole(state, "l2", "support");
    expect(simulate(state, data).hasSupport).toBe(true);
    state = setRole(state, "l2", "opposition");
    state = setRole(state, MINORITIES_ID, "support");
    expect(simulate(state, data).hasSupport).toBe(true);
    expect(simulate(setRole(state, "l1", "coalition"), data)).toMatchObject({ hasCoalition: true, hasSupport: true });
  });

  it("does not depend on role keys of lists that do not exist", () => {
    expect(setRole(initialState(data), "nobody", "coalition")).toEqual(initialState(data));
  });
});
