import { FALLBACK_PARTY_COLOR, partyColor } from "./color";
import { hemicycleLayout } from "./hemicycle-layout";

/*
 * JPG export of a game screen, 1200 x 630 (the size social sites show), in the
 * cardboard look. The picture is first described as plain data (`imageModel`:
 * pure, no canvas, fully testable), then painted with standard Canvas 2D calls
 * (`drawImage`), then saved (`downloadJpg`).
 *
 * No free text reaches the picture: it holds only the strings the caller passes
 * (the title, the section headings, the group labels, the result lines, the
 * footer) and numbers. The caller passes party names from the data, copy from
 * its own text file and a fixed footer, never text the player typed.
 */

export const IMAGE_WIDTH = 1200;
export const IMAGE_HEIGHT = 630;
/** A group label is never longer than this many characters; a longer one ends with "…". */
export const MAX_LABEL_LENGTH = 28;
/** The result lines take at most this many lines on the picture; the rest is cut with "…". */
export const MAX_RESULT_LINES = 4;

/** The kit's board colours (kit.css: --jc-paper, --jc-ink), and the table the card lies on. */
const PAPER = "#f4ecd8";
const INK = "#14122b";
const TABLE = "#e3d6b4";

// Layout, in canvas pixels.
const FRAME = { x: 20, y: 20, width: 1150, height: 560 };
const SHADOW = 10;
const FRAME_LINE = 5;
const LEFT = 56;
const RIGHT = 1134;
const TITLE = { y: 78, size: 38, rule: 96 };
const HEMICYCLE = { x: 56, y: 112, scale: 5.4 };
const LEGEND = { x: 640, top: 114, bottom: 424, heading: 34, headingGap: 12, minRow: 16, maxRow: 38, countWidth: 76 };
const RESULT = { rule: 436, firstBaseline: 470, lineHeight: 32, size: 26, maxChars: 68 };
const FOOTER = { y: 616, size: 20 };

export interface ImageSeatGroup {
  color: string;
  label: string;
  count: number;
  /**
   * A heading ("Coaliție", "Sprijin") written above the groups that follow it. Groups
   * in a row with the same section share one heading; a group with none gets no heading.
   */
  section?: string;
}

export interface ImageInput {
  title: string;
  /** The outcome: one sentence per entry. A long sentence wraps; the first one is drawn heavier. */
  lines: string[];
  /** Groups in drawing order, from the far left of the hemicycle. */
  seats: ImageSeatGroup[];
  /** Seats in the chamber. The seats no group takes are drawn empty. */
  total: number;
  footer: string;
  /** A CSS font-family list for every text; "sans-serif" when missing. */
  fontFamily?: string;
}

export type ImageTextRole = "title" | "section" | "label" | "count" | "result" | "footer";

export type ImageBlock =
  | { kind: "rect"; x: number; y: number; width: number; height: number; fill: string | null; stroke: string | null; lineWidth: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; color: string; lineWidth: number; dash: number[] }
  | { kind: "seat"; x: number; y: number; r: number; fill: string | null }
  | {
      kind: "text";
      role: ImageTextRole;
      text: string;
      x: number;
      /** The baseline. */
      y: number;
      size: number;
      weight: 400 | 800;
      align: "left" | "center" | "right";
      color: string;
      /** The widest the text may be drawn; wider text is squeezed to it. */
      maxWidth: number;
    };

export interface ImageModel {
  width: 1200;
  height: 630;
  fontFamily: string;
  /** In drawing order: later blocks cover earlier ones. */
  blocks: ImageBlock[];
}

const characters = (text: string): string[] => Array.from(text);
/** One line of single spaces: a name from the data cannot break the layout with a line break or a tab. */
const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim();
const wholeNumber = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0);

/** At most `max` characters, the last one "…" when something was cut. Counts characters, not UTF-16 units. */
function ellipsize(text: string, max: number): string {
  const chars = characters(text);
  return chars.length <= max ? text : `${chars.slice(0, max - 1).join("").trimEnd()}…`;
}

/** Greedy word wrap by character count; a word longer than a line is cut. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ").filter(Boolean)) {
    if (line && characters(line).length + 1 + characters(word).length <= max) {
      line += ` ${word}`;
      continue;
    }
    if (line) lines.push(line);
    let rest = characters(word);
    while (rest.length > max) {
      lines.push(rest.slice(0, max).join(""));
      rest = rest.slice(max);
    }
    line = rest.join("");
  }
  if (line) lines.push(line);
  return lines;
}

/** The picture of a screen, as data: size, font and the blocks to paint. Pure. */
export function imageModel(input: ImageInput): ImageModel {
  const blocks: ImageBlock[] = [];
  const text = (
    role: ImageTextRole,
    value: string,
    x: number,
    y: number,
    size: number,
    weight: 400 | 800,
    align: "left" | "center" | "right",
    maxWidth: number,
  ) => blocks.push({ kind: "text", role, text: value, x, y, size, weight, align, color: INK, maxWidth });

  // The table, the card with its hard shadow.
  blocks.push({ kind: "rect", x: 0, y: 0, width: IMAGE_WIDTH, height: IMAGE_HEIGHT, fill: TABLE, stroke: null, lineWidth: 0 });
  blocks.push({ kind: "rect", x: FRAME.x + SHADOW, y: FRAME.y + SHADOW, width: FRAME.width, height: FRAME.height, fill: INK, stroke: null, lineWidth: 0 });
  blocks.push({ kind: "rect", ...FRAME, fill: PAPER, stroke: INK, lineWidth: FRAME_LINE });

  // Title with the dashed rule of the kit's boxes.
  text("title", oneLine(input.title).toUpperCase(), LEFT, TITLE.y, TITLE.size, 800, "left", RIGHT - LEFT);
  const rule = (y: number): ImageBlock => ({ kind: "line", x1: LEFT, y1: y, x2: RIGHT, y2: y, color: INK, lineWidth: 2, dash: [8, 6] });
  blocks.push(rule(TITLE.rule));

  // The hemicycle: the kit's layout, scaled and moved to its place.
  const total = wholeNumber(input.total);
  const fills: Array<string | null> = Array.from({ length: total }, () => null);
  let next = 0;
  for (const group of input.seats) {
    for (let i = 0; i < wholeNumber(group.count) && next < total; i += 1) fills[next++] = partyColor(group.color);
  }
  hemicycleLayout(total).forEach((seat, i) => {
    blocks.push({
      kind: "seat",
      x: HEMICYCLE.x + seat.x * HEMICYCLE.scale,
      y: HEMICYCLE.y + seat.y * HEMICYCLE.scale,
      r: seat.r * HEMICYCLE.scale,
      fill: fills[i] ?? null,
    });
  });

  // The legend: a swatch, the label and the seats of each group, under its section heading.
  type Item = { heading: string } | { group: ImageSeatGroup };
  const items: Item[] = [];
  let section: string | undefined;
  for (const group of input.seats) {
    const heading = group.section === undefined ? undefined : ellipsize(oneLine(group.section), 20).toUpperCase();
    if (heading !== undefined && heading !== section) items.push({ heading });
    section = heading;
    items.push({ group });
  }
  const headings = items.filter((item) => "heading" in item).length;
  const groups = items.length - headings;
  const headingsHeight = headings * LEGEND.heading + Math.max(0, headings - 1) * LEGEND.headingGap;
  const row = Math.min(
    LEGEND.maxRow,
    Math.max(LEGEND.minRow, groups === 0 ? LEGEND.maxRow : Math.floor((LEGEND.bottom - LEGEND.top - headingsHeight) / groups)),
  );
  const labelSize = Math.round(row * 0.68);
  const swatch = Math.round(row * 0.62);
  const labelX = LEGEND.x + swatch + 12;
  let y = LEGEND.top;
  let firstHeading = true;
  for (const item of items) {
    if ("heading" in item) {
      if (!firstHeading) y += LEGEND.headingGap;
      firstHeading = false;
      text("section", item.heading, LEGEND.x, y + 22, 20, 800, "left", RIGHT - LEGEND.x);
      y += LEGEND.heading;
      continue;
    }
    const baseline = Math.round(y + row / 2 + labelSize * 0.35);
    blocks.push({ kind: "rect", x: LEGEND.x, y: y + (row - swatch) / 2, width: swatch, height: swatch, fill: partyColor(item.group.color), stroke: INK, lineWidth: 2 });
    text("label", ellipsize(oneLine(item.group.label), MAX_LABEL_LENGTH), labelX, baseline, labelSize, 800, "left", RIGHT - LEGEND.countWidth - labelX);
    text("count", String(wholeNumber(item.group.count)), RIGHT, baseline, labelSize, 800, "right", LEGEND.countWidth - 8);
    y += row;
  }

  // The outcome.
  const lines: Array<{ text: string; weight: 400 | 800 }> = [];
  input.lines.forEach((line, index) => {
    for (const part of wrap(oneLine(line), RESULT.maxChars)) lines.push({ text: part, weight: index === 0 ? 800 : 400 });
  });
  if (lines.length > 0) blocks.push(rule(RESULT.rule));
  lines.slice(0, MAX_RESULT_LINES).forEach((line, i) => {
    const cut = lines.length > MAX_RESULT_LINES && i === MAX_RESULT_LINES - 1;
    const value = cut ? `${characters(line.text).slice(0, RESULT.maxChars - 1).join("").trimEnd()}…` : line.text;
    text("result", value, LEFT, RESULT.firstBaseline + i * RESULT.lineHeight, RESULT.size, line.weight, "left", RIGHT - LEFT);
  });

  // The fixed footer, on the table under the card.
  text("footer", input.footer, IMAGE_WIDTH / 2, FOOTER.y, FOOTER.size, 400, "center", IMAGE_WIDTH - 2 * LEFT);

  return { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, fontFamily: input.fontFamily?.trim() || "sans-serif", blocks };
}

/** Sets a fill colour; one the canvas cannot read leaves the neutral grey, never the colour of the block before. */
function fillWith(ctx: CanvasRenderingContext2D, color: string): void {
  ctx.fillStyle = FALLBACK_PARTY_COLOR;
  ctx.fillStyle = color;
}

const SEAT_OUTLINE = 0.25 * HEMICYCLE.scale;
const EMPTY_SEAT_ALPHA = 0.35;

/** Paints a model with standard Canvas 2D calls only. */
export function drawImage(model: ImageModel, ctx: CanvasRenderingContext2D): void {
  for (const block of model.blocks) {
    ctx.save();
    switch (block.kind) {
      case "rect":
        if (block.fill !== null) {
          fillWith(ctx, block.fill);
          ctx.fillRect(block.x, block.y, block.width, block.height);
        }
        if (block.stroke !== null) {
          ctx.strokeStyle = block.stroke;
          ctx.lineWidth = block.lineWidth;
          ctx.strokeRect(block.x, block.y, block.width, block.height);
        }
        break;
      case "line":
        ctx.strokeStyle = block.color;
        ctx.lineWidth = block.lineWidth;
        ctx.setLineDash(block.dash);
        ctx.beginPath();
        ctx.moveTo(block.x1, block.y1);
        ctx.lineTo(block.x2, block.y2);
        ctx.stroke();
        break;
      case "seat":
        ctx.beginPath();
        ctx.arc(block.x, block.y, block.r, 0, Math.PI * 2);
        if (block.fill !== null) {
          fillWith(ctx, block.fill);
          ctx.fill();
        } else {
          ctx.globalAlpha = EMPTY_SEAT_ALPHA;
        }
        ctx.strokeStyle = INK;
        ctx.lineWidth = SEAT_OUTLINE;
        ctx.stroke();
        break;
      case "text":
        ctx.font = `${block.weight} ${block.size}px ${model.fontFamily}`;
        ctx.textAlign = block.align;
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = block.color;
        ctx.fillText(block.text, block.x, block.y, block.maxWidth);
        break;
    }
    ctx.restore();
  }
}

/** The display font the page sets on the game, ending in sans-serif; "sans-serif" alone when it sets none. */
export function fontFamilyOf(element: Element | null): string {
  const value = element ? window.getComputedStyle(element).getPropertyValue("--jc-font-display").trim() : "";
  return value ? `${value}, sans-serif` : "sans-serif";
}

/** A canvas of the model's size with the model drawn on it; null when the browser gives no 2d context. */
export function renderCanvas(
  model: ImageModel,
  createCanvas: () => HTMLCanvasElement = () => document.createElement("canvas"),
): HTMLCanvasElement | null {
  const canvas = createCanvas();
  canvas.width = model.width;
  canvas.height = model.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  drawImage(model, ctx);
  return canvas;
}

/** Saves the canvas as a JPEG file, 92% quality. Resolves when the browser has been handed the file. */
export function downloadJpg(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        }
        resolve();
      },
      "image/jpeg",
      0.92,
    );
  });
}
