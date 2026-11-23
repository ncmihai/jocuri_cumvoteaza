import { useMemo } from "react";
import { partyColor } from "./color";
import { HEMICYCLE_BOX, hemicycleLayout } from "./hemicycle-layout";

export interface HemicycleGroup {
  color: string;
  label: string;
  count: number;
}

export interface HemicycleProps {
  /** Groups in drawing order, from the far left. The caller sorts them. */
  seats: HemicycleGroup[];
  /** Seats in the chamber. Seats no group takes are drawn empty. */
  total: number;
  title: string;
}

function wholeSeats(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

/**
 * A parliament chart as an SVG. The accessible name lists every group with
 * its seats, so colour is never the only signal; the numbers beside the colours
 * are the caller's to show.
 */
export function Hemicycle({ seats, total, title }: HemicycleProps) {
  const size = wholeSeats(total);
  const layout = useMemo(() => hemicycleLayout(size), [size]);
  const fills: string[] = [];
  for (const group of seats) {
    const fill = partyColor(group.color);
    for (let i = 0; i < wholeSeats(group.count) && fills.length < layout.length; i += 1) fills.push(fill);
  }
  const summary = seats.map((group) => `${group.label} ${wholeSeats(group.count)}`).join(", ");
  const label = summary ? `${title}: ${summary}` : title;
  return (
    <svg
      className="jc-hemicycle"
      viewBox={`0 0 ${HEMICYCLE_BOX.width} ${HEMICYCLE_BOX.height}`}
      role="img"
      aria-label={label}
    >
      {layout.map((seat, i) => {
        const fill = fills[i];
        return (
          <circle
            key={i}
            className={fill === undefined ? "jc-seat jc-seat-empty" : "jc-seat"}
            cx={seat.x}
            cy={seat.y}
            r={seat.r}
            fill={fill}
          />
        );
      })}
    </svg>
  );
}
