import type { SimList } from "./types";

/** Seats needed for a majority of `total`: floor(total / 2) + 1. */
export function majorityOf(total: number): number {
  return Math.floor(total / 2) + 1;
}

export type Role = "coalition" | "support" | "opposition";
export type Outcome = "majority" | "minority-supported" | "fails";

/**
 * Investiture vote. A coalition of zero seats always fails: nobody proposes
 * a government, whatever the support parties could add.
 * A party with no entry in `roles` counts as opposition.
 */
export function investitureOutcome(
  seats: Record<string, number>,
  roles: Record<string, Role>,
  total: number,
): { outcome: Outcome; coalition: number; withSupport: number; needed: number } {
  let coalition = 0;
  let support = 0;
  for (const [id, n] of Object.entries(seats)) {
    if (!Number.isFinite(n)) continue;
    const role = roles[id];
    if (role === "coalition") coalition += n;
    else if (role === "support") support += n;
  }
  const withSupport = coalition + support;
  const needed = majorityOf(total);
  let outcome: Outcome = "fails";
  if (coalition > 0) {
    if (coalition >= needed) outcome = "majority";
    else if (withSupport >= needed) outcome = "minority-supported";
  }
  return { outcome, coalition, withSupport, needed };
}

/** Relative gap under which two D'Hondt cross-products count as equal (float noise, not a real difference). */
const QUOTIENT_TOLERANCE = 1e-9;

/**
 * The parties that take each seat, in the order D'Hondt hands them out.
 * Only weights above zero take part, so with no such weight the sequence is
 * empty. A quotient tie goes to the higher original weight, then to the id
 * ascending; the parties are walked in that fixed order, so the result never
 * depends on the order they arrive in.
 */
function dhondtSequence(weights: Record<string, number>, seats: number): string[] {
  const entries = Object.entries(weights)
    .filter(([, w]) => Number.isFinite(w) && w > 0)
    .sort(([ia, wa], [ib, wb]) => wb - wa || (ia < ib ? -1 : ia > ib ? 1 : 0))
    .map(([id, weight]) => ({ id, weight, won: 0 }));
  const count = Number.isFinite(seats) ? Math.max(0, Math.floor(seats)) : 0;
  const sequence: string[] = [];
  for (let seat = 0; seat < count && entries.length > 0; seat += 1) {
    let best = entries[0]!;
    for (const candidate of entries) {
      // candidate quotient > best quotient, cross-multiplied to avoid dividing.
      // Products that differ only by float noise are a tie: the earlier entry
      // (higher weight, then id) keeps the seat.
      const p = candidate.weight * (best.won + 1);
      const q = best.weight * (candidate.won + 1);
      if (p > q && p - q > QUOTIENT_TOLERANCE * Math.max(Math.abs(p), Math.abs(q))) {
        best = candidate;
      }
    }
    best.won += 1;
    sequence.push(best.id);
  }
  return sequence;
}

/**
 * D'Hondt allocation. Every key of `weights` appears in the result. Weights
 * at or below zero get nothing; with no positive weight nobody gets a seat.
 */
export function dhondt(weights: Record<string, number>, seats: number): Record<string, number> {
  const result: Record<string, number> = {};
  for (const id of Object.keys(weights)) result[id] = 0;
  for (const id of dhondtSequence(weights, seats)) result[id] = (result[id] ?? 0) + 1;
  return result;
}

/**
 * Electoral threshold in percent by number of parties in the list:
 * 5 for one, 8 for two, 9 for three, 10 for four or more.
 * Check against Law 208/2015 art. 94 before release.
 */
export function thresholdFor(allianceMembers: number): number {
  if (!(allianceMembers > 1)) return 5;
  if (allianceMembers < 3) return 8;
  if (allianceMembers < 4) return 9;
  return 10;
}

/**
 * Seats per list from national shares. Lists under their threshold, and the
 * "other" entry, get none. With no qualifying list everyone gets zero.
 */
export function seatsFromShares(
  lists: Array<Pick<SimList, "id" | "share" | "allianceMembers">>,
  seats: number,
): Record<string, number> {
  const qualifying: Record<string, number> = {};
  for (const list of lists) {
    if (list.id === "other") continue;
    if (Number.isFinite(list.share) && list.share >= thresholdFor(list.allianceMembers)) {
      qualifying[list.id] = list.share;
    }
  }
  const given = dhondt(qualifying, seats);
  const result: Record<string, number> = {};
  for (const list of lists) result[list.id] = given[list.id] ?? 0;
  return result;
}

/** Ministries per coalition party, D'Hondt over their seats. No coalition seats, no ministries. */
export function shareMinistries(
  coalitionSeats: Record<string, number>,
  ministryCount: number,
): Record<string, number> {
  return dhondt(coalitionSeats, ministryCount);
}

/**
 * ministryId -> partyId. Walks the D'Hondt sequence over the coalition seats
 * and gives the next ministry, in `ministryIds` order, to the party whose
 * quotient comes next. Ministries left over (no coalition seats) stay unassigned.
 */
export function autoAssign(
  ministryIds: string[],
  coalitionSeats: Record<string, number>,
): Record<string, string> {
  const sequence = dhondtSequence(coalitionSeats, ministryIds.length);
  const result: Record<string, string> = {};
  sequence.forEach((partyId, i) => {
    const ministryId = ministryIds[i];
    if (ministryId !== undefined) result[ministryId] = partyId;
  });
  return result;
}

/**
 * Seats descending, then shortName in Romanian collation, then id ascending
 * (code-unit order), so the result never depends on the input order.
 * Returns a new array.
 */
export function sortParties<T extends { shortName: string; id?: string }>(
  parties: T[],
  seatsOf: (p: T) => number,
): T[] {
  return [...parties].sort(
    (a, b) =>
      seatsOf(b) - seatsOf(a) ||
      a.shortName.localeCompare(b.shortName, "ro") ||
      compareIds(a.id ?? "", b.id ?? ""),
  );
}

function compareIds(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
