import { investitureOutcome, seatsFromShares } from "./logic";
import type { Role } from "./logic";
import type { CoalitionSimData } from "./types";

export type Chamber = "deputies" | "senate";
export interface Seats {
  deputies: number;
  senate: number;
}

/** What the player can change on one list. */
export interface ListState {
  /** National share in percent, deputies list. */
  share: number;
  /** Parties in the alliance, 1 to MAX_ALLIANCE; sets the electoral threshold. */
  allianceMembers: number;
  role: Role;
  /** Seats the player typed; they replace that chamber's seats for this list. */
  seatsTyped?: Partial<Record<Chamber, number>>;
}

export interface SimState {
  /** The data's lists, then the parties the player added. */
  lists: Record<string, ListState>;
  /** Ids of the added parties, in the order they were added. */
  added: string[];
  minorityRole: Role;
  /** False until the player moves a share or an alliance count: then seats show the real result. */
  approximated: boolean;
}

/** The list that sums every list under 1%. It has a share but never seats or a role. */
export const OTHER_ID = "other";
/** Key of the minorities' block in the seat and role maps. */
export const MINORITIES_ID = "minorities";
/** Ids of the parties the player can add; their names are "new party A/B/C". */
export const NEW_PARTY_IDS = ["new-a", "new-b", "new-c"] as const;
export const MAX_ALLIANCE = 6;

const round2 = (n: number): number => Math.round(n * 100) / 100;
const clamp = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n));
const clampAlliance = (n: number): number => (Number.isFinite(n) ? clamp(Math.round(n), 1, MAX_ALLIANCE) : 1);

/** The real result: data shares, real seats, nobody in the coalition. */
export function initialState(data: CoalitionSimData): SimState {
  const lists: Record<string, ListState> = {};
  for (const list of data.lists) {
    lists[list.id] = { share: list.share, allianceMembers: clampAlliance(list.allianceMembers), role: "opposition" };
  }
  return { lists, added: [], minorityRole: "opposition", approximated: false };
}

/** Back to the real result. Roles are the player's own choice, not part of the result: they stay. */
export function resetToReal(state: SimState, data: CoalitionSimData): SimState {
  const fresh = initialState(data);
  for (const [id, list] of Object.entries(fresh.lists)) {
    list.role = state.lists[id]?.role ?? list.role;
  }
  return { ...fresh, minorityRole: state.minorityRole };
}

/** Percent of the votes no list holds yet; never negative. */
export function remainingShare(state: SimState): number {
  const used = Object.values(state.lists).reduce((sum, list) => sum + list.share, 0);
  return Math.max(0, round2(100 - used));
}

/** The most a list's share can reach: what it has plus what is still free, never above 100. */
export function maxShare(state: SimState, id: string): number {
  const list = state.lists[id];
  return list ? round2(Math.min(100, list.share + remainingShare(state))) : 0;
}

function update(state: SimState, id: string, patch: Partial<ListState>, approximated = state.approximated): SimState {
  const list = state.lists[id];
  if (!list) return state;
  return { ...state, approximated, lists: { ...state.lists, [id]: { ...list, ...patch } } };
}

/** Moves a share, stopping at 0 and at what is left of the 100%. A move that changes nothing returns the same state. */
export function setShare(state: SimState, id: string, value: number): SimState {
  const list = state.lists[id];
  if (!list || !Number.isFinite(value)) return state;
  const next = round2(clamp(value, 0, maxShare(state, id)));
  return next === round2(list.share) ? state : update(state, id, { share: next }, true);
}

export function setAlliance(state: SimState, id: string, value: number): SimState {
  const list = state.lists[id];
  if (!list || id === OTHER_ID) return state;
  const next = clampAlliance(value);
  return next === list.allianceMembers ? state : update(state, id, { allianceMembers: next }, true);
}

export function setRole(state: SimState, id: string, role: Role): SimState {
  if (id === MINORITIES_ID) return { ...state, minorityRole: role };
  return id === OTHER_ID ? state : update(state, id, { role });
}

/** Adds "new party A", then B, then C, each with no votes. After three it changes nothing. */
export function addNewParty(state: SimState): SimState {
  const id = NEW_PARTY_IDS[state.added.length];
  if (id === undefined) return state;
  return {
    ...state,
    added: [...state.added, id],
    lists: { ...state.lists, [id]: { share: 0, allianceMembers: 1, role: "opposition" } },
  };
}

/** Seats of each chamber the lists share; the minorities' deputies are not among them. */
export function chamberPools(data: CoalitionSimData): Seats {
  return {
    deputies: Math.max(0, data.seatsTotal.deputies - data.minoritySeats),
    senate: Math.max(0, data.seatsTotal.senate),
  };
}

const CHAMBERS: Chamber[] = ["deputies", "senate"];

/**
 * Seats of every list. Until the player moves a share or an alliance count these are
 * the real seats, with typed seats in place of a list's own. After that, per chamber:
 * the lists with typed seats get them first (in id order, never past the pool), and
 * D'Hondt over the current shares gives what is left to the other lists. So a typed
 * value always stays, and the seats given in a chamber never pass its pool.
 */
export function listSeats(state: SimState, data: CoalitionSimData): Record<string, Seats> {
  const pools = chamberPools(data);
  const real = new Map(data.lists.map((list) => [list.id, list.realSeats]));
  const result: Record<string, Seats> = {};
  for (const id of Object.keys(state.lists)) result[id] = { deputies: 0, senate: 0 };
  for (const chamber of CHAMBERS) {
    if (!state.approximated) {
      for (const [id, list] of Object.entries(state.lists)) {
        result[id]![chamber] = list.seatsTyped?.[chamber] ?? real.get(id)?.[chamber] ?? 0;
      }
      continue;
    }
    let left = pools[chamber];
    const typed = Object.keys(state.lists)
      .filter((id) => id !== OTHER_ID && state.lists[id]?.seatsTyped?.[chamber] !== undefined)
      .sort(compareIds);
    for (const id of typed) {
      const held = Math.min(left, Math.max(0, state.lists[id]?.seatsTyped?.[chamber] ?? 0));
      result[id]![chamber] = held;
      left -= held;
    }
    const rest = Object.entries(state.lists)
      .filter(([id]) => !typed.includes(id))
      .map(([id, list]) => ({ id, share: list.share, allianceMembers: list.allianceMembers }));
    const shared = seatsFromShares(rest, left);
    for (const { id } of rest) result[id]![chamber] = shared[id] ?? 0;
  }
  return result;
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * The most seats a list can hold in a chamber. Before the seats are computed the other
 * lists keep theirs, so it is what they leave of the pool; once computed, the other
 * lists with typed seats come first and the rest shrink to make room.
 */
export function maxTypedSeats(state: SimState, data: CoalitionSimData, id: string, chamber: Chamber): number {
  const held = state.approximated ? null : listSeats(state, data);
  let others = 0;
  for (const [otherId, list] of Object.entries(state.lists)) {
    if (otherId === id) continue;
    if (held) others += held[otherId]?.[chamber] ?? 0;
    else if (otherId !== OTHER_ID) others += list.seatsTyped?.[chamber] ?? 0;
  }
  return Math.max(0, chamberPools(data)[chamber] - others);
}

/** The player types a seat count for one list in one chamber; it stops at what the pool leaves. */
export function setTypedSeats(state: SimState, data: CoalitionSimData, id: string, chamber: Chamber, value: number): SimState {
  const list = state.lists[id];
  if (!list || id === OTHER_ID || !Number.isFinite(value)) return state;
  const next = clamp(Math.round(value), 0, maxTypedSeats(state, data, id, chamber));
  return update(state, id, { seatsTyped: { ...list.seatsTyped, [chamber]: next } });
}

export interface Simulation {
  /** Every list, plus the minorities' block under MINORITIES_ID. */
  seats: Record<string, Seats>;
  /** Seats held by the lists (not the minorities) against what the chambers give them. */
  given: Seats;
  pools: Seats;
  /** Seats of the coalition parties and of the support parties, per chamber. */
  coalition: Seats;
  support: Seats;
  total: number;
  /** Some list or the minorities' block has the coalition role. */
  hasCoalition: boolean;
  /** Some list or the minorities' block has the support role. */
  hasSupport: boolean;
  outcome: ReturnType<typeof investitureOutcome>;
}

/** Everything the screen reads, from the state alone. The outcome uses the joint sitting. */
export function simulate(state: SimState, data: CoalitionSimData): Simulation {
  const seats = listSeats(state, data);
  const pools = chamberPools(data);
  const given: Seats = { deputies: 0, senate: 0 };
  for (const held of Object.values(seats)) {
    given.deputies += held.deputies;
    given.senate += held.senate;
  }
  seats[MINORITIES_ID] = { deputies: data.minoritySeats, senate: 0 };
  const roles: Record<string, Role> = { [MINORITIES_ID]: state.minorityRole };
  for (const [id, list] of Object.entries(state.lists)) if (id !== OTHER_ID) roles[id] = list.role;
  const total = data.seatsTotal.deputies + data.seatsTotal.senate;
  const joint: Record<string, number> = {};
  const byRole = { coalition: { deputies: 0, senate: 0 }, support: { deputies: 0, senate: 0 } };
  for (const [id, held] of Object.entries(seats)) {
    joint[id] = held.deputies + held.senate;
    const role = roles[id];
    if (role === "coalition" || role === "support") {
      byRole[role].deputies += held.deputies;
      byRole[role].senate += held.senate;
    }
  }
  return {
    seats,
    given,
    pools,
    ...byRole,
    total,
    hasCoalition: Object.values(roles).includes("coalition"),
    hasSupport: Object.values(roles).includes("support"),
    outcome: investitureOutcome(joint, roles, total),
  };
}
