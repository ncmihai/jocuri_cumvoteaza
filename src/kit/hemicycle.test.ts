import { describe, expect, it } from "vitest";
import { HEMICYCLE_BOX, defaultRows, hemicycleLayout } from "./hemicycle-layout";

describe("hemicycleLayout", () => {
  it("places exactly the number of seats asked for", () => {
    expect(hemicycleLayout(331)).toHaveLength(331);
    expect(hemicycleLayout(465)).toHaveLength(465);
    for (const total of [1, 7, 134, 330]) expect(hemicycleLayout(total)).toHaveLength(total);
  });

  it("places no seats for zero, a negative number or nothing sensible", () => {
    expect(hemicycleLayout(0)).toEqual([]);
    expect(hemicycleLayout(-5)).toEqual([]);
  });

  it("keeps every seat inside the box, above the baseline", () => {
    for (const total of [1, 134, 330, 331, 465]) {
      for (const seat of hemicycleLayout(total)) {
        expect(seat.x - seat.r).toBeGreaterThanOrEqual(0);
        expect(seat.x + seat.r).toBeLessThanOrEqual(HEMICYCLE_BOX.width);
        expect(seat.y - seat.r).toBeGreaterThanOrEqual(0);
        expect(seat.y).toBeLessThanOrEqual(HEMICYCLE_BOX.cy + 0.001);
      }
    }
  });

  it("numbers seats from the far left to the far right", () => {
    const seats = hemicycleLayout(134);
    expect(seats[0]!.x).toBeLessThan(seats[seats.length - 1]!.x);
    const ts = seats.map((seat) => seat.t);
    expect([...ts].sort((a, b) => a - b)).toEqual(ts);
  });

  it("never lets two dots overlap", () => {
    const seats = hemicycleLayout(465);
    let nearest = Infinity;
    for (let i = 0; i < seats.length; i++) {
      for (let j = i + 1; j < seats.length; j++) {
        nearest = Math.min(nearest, Math.hypot(seats[i]!.x - seats[j]!.x, seats[i]!.y - seats[j]!.y));
      }
    }
    expect(nearest).toBeGreaterThan(seats[0]!.r * 2);
  });

  it("uses more rows for a larger chamber", () => {
    expect(defaultRows(330)).toBeGreaterThan(defaultRows(134));
  });

  // Fixture: seats 0, 165 and 329 of the site's own hemicycleLayout(330)
  // (cumsevoteaza apps/web/lib/hemicycle.ts), run once and copied here. The
  // port must give the same output for the same input.
  it("matches the site's layout for 330 seats", () => {
    const seats = hemicycleLayout(330);
    expect(seats[0]).toEqual({ x: 3, y: 51.99999999999999, r: 1.3922444444444444, t: 0, row: 9 });
    expect(seats[165]).toEqual({ x: 50, y: 17.951111111111118, r: 1.3922444444444444, t: 0.5, row: 5 });
    expect(seats[329]).toEqual({ x: 97, y: 52.00000000000002, r: 1.3922444444444444, t: 1.0000000000000002, row: 9 });
  });
});
