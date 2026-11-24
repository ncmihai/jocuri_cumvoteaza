/**
 * A canvas context for tests: jsdom has no canvas. It records what it is asked and has
 * only the standard Canvas 2D calls the drawing uses, so any other call throws.
 */
export function fakeContext() {
  const calls: Array<{ name: string; args: unknown[] }> = [];
  const fills: string[] = [];
  const drawnTexts: Array<{ text: string; font: string; x: number; y: number; maxWidth: number | undefined; align: string }> = [];
  const state = { fillStyle: "", strokeStyle: "", lineWidth: 0, globalAlpha: 1, font: "", textAlign: "", textBaseline: "" };
  const record =
    (name: string, extra?: (...args: unknown[]) => void) =>
    (...args: unknown[]) => {
      calls.push({ name, args });
      extra?.(...args);
    };
  const ctx = Object.assign(state, {
    save: record("save"),
    restore: record("restore"),
    beginPath: record("beginPath"),
    arc: record("arc"),
    moveTo: record("moveTo"),
    lineTo: record("lineTo"),
    fill: record("fill", () => fills.push(state.fillStyle)),
    stroke: record("stroke"),
    fillRect: record("fillRect"),
    strokeRect: record("strokeRect"),
    setLineDash: record("setLineDash"),
    fillText: record("fillText", (text, x, y, maxWidth) =>
      drawnTexts.push({
        text: text as string,
        font: state.font,
        x: x as number,
        y: y as number,
        maxWidth: maxWidth as number | undefined,
        align: state.textAlign,
      }),
    ),
  });
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, fills, drawnTexts };
}
