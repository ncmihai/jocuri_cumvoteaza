import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAX_LABEL_LENGTH,
  downloadJpg,
  drawImage,
  fontFamilyOf,
  imageModel,
  renderCanvas,
} from "./export-image";
import type { ImageBlock, ImageInput, ImageModel } from "./export-image";
import { fakeContext } from "./__fixtures__/fake-context";
import { hemicycleLayout } from "./hemicycle-layout";

type TextBlock = Extract<ImageBlock, { kind: "text" }>;
type SeatBlock = Extract<ImageBlock, { kind: "seat" }>;

const texts = (model: ImageModel): TextBlock[] => model.blocks.filter((b): b is TextBlock => b.kind === "text");
const seatBlocks = (model: ImageModel): SeatBlock[] => model.blocks.filter((b): b is SeatBlock => b.kind === "seat");

const FOOTER = "cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real";

function input(overrides: Partial<ImageInput> = {}): ImageInput {
  return {
    title: "Coaliția: simulare",
    lines: ["Coaliția are 187 din 234 voturi necesare la învestire.", "Nu are majoritate la învestire."],
    seats: [
      { color: "#d62828", label: "Unu", count: 187, section: "Coaliție" },
      { color: "#1d4ed8", label: "Doi", count: 140, section: "Sprijin" },
    ],
    total: 466,
    footer: FOOTER,
    ...overrides,
  };
}

describe("imageModel: the canvas and the order of drawing", () => {
  it("is 1200 x 630 and starts with a background that covers the whole canvas (a JPG has no transparency)", () => {
    const model = imageModel(input());
    expect(model.width).toBe(1200);
    expect(model.height).toBe(630);
    expect(model.blocks[0]).toMatchObject({ kind: "rect", x: 0, y: 0, width: 1200, height: 630 });
    expect((model.blocks[0] as { fill: string | null }).fill).toBeTruthy();
  });

  it("takes the font family it is given, and sans-serif when none", () => {
    expect(imageModel(input()).fontFamily).toBe("sans-serif");
    expect(imageModel(input({ fontFamily: '"Space Grotesk", sans-serif' })).fontFamily).toBe('"Space Grotesk", sans-serif');
  });

  it("is pure: the same input gives the same model and the input is not changed", () => {
    const given = input();
    const copy = structuredClone(given);
    expect(imageModel(given)).toEqual(imageModel(given));
    expect(given).toEqual(copy);
  });

  it("keeps every block on the canvas, also with many groups and long result lines", () => {
    const many = Array.from({ length: 14 }, (_, i) => ({
      color: "#8e8ca8",
      label: `Partid ${i} ${"x".repeat(40)}`,
      count: 30 + i,
      section: i < 7 ? "Coaliție" : "Sprijin",
    }));
    const model = imageModel(input({ seats: many, lines: ["a ".repeat(200), "b ".repeat(200)] }));
    for (const block of model.blocks) {
      if (block.kind === "rect") {
        expect(block.x, "rect x").toBeGreaterThanOrEqual(0);
        expect(block.y, "rect y").toBeGreaterThanOrEqual(0);
        expect(block.x + block.width, "rect right").toBeLessThanOrEqual(1200);
        expect(block.y + block.height, "rect bottom").toBeLessThanOrEqual(630);
      } else if (block.kind === "seat") {
        expect(block.x - block.r).toBeGreaterThanOrEqual(0);
        expect(block.x + block.r).toBeLessThanOrEqual(1200);
        expect(block.y - block.r).toBeGreaterThanOrEqual(0);
        expect(block.y + block.r).toBeLessThanOrEqual(630);
      } else if (block.kind === "line") {
        expect(Math.min(block.x1, block.x2)).toBeGreaterThanOrEqual(0);
        expect(Math.max(block.x1, block.x2)).toBeLessThanOrEqual(1200);
        expect(Math.max(block.y1, block.y2)).toBeLessThanOrEqual(630);
      } else {
        expect(block.y, `${block.text} baseline`).toBeGreaterThan(0);
        expect(block.y, `${block.text} baseline`).toBeLessThanOrEqual(630);
        expect(block.maxWidth, `${block.text} width`).toBeGreaterThan(0);
        expect(block.maxWidth, `${block.text} width`).toBeLessThanOrEqual(1200);
      }
    }
  });
});

describe("imageModel: only these words reach the image", () => {
  it("has no text but the title, the section headings, the labels, the counts, the result lines and the footer", () => {
    const model = imageModel(input());
    const allowed = new Set([
      "COALIȚIA: SIMULARE",
      "COALIȚIE",
      "SPRIJIN",
      "Unu",
      "187",
      "Doi",
      "140",
      "Coaliția are 187 din 234 voturi necesare la învestire.",
      "Nu are majoritate la învestire.",
      FOOTER,
    ]);
    expect(texts(model).map((b) => b.text).sort()).toEqual([...allowed].sort());
  });

  it("writes the footer exactly as given, once, and no other text block holds it", () => {
    const model = imageModel(input());
    expect(texts(model).filter((b) => b.text === FOOTER)).toHaveLength(1);
    const english = imageModel(input({ footer: "cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result" }));
    expect(texts(english).some((b) => b.text === "cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result")).toBe(true);
  });

  it("writes the outcome line whole, and when it is long, as the same words on several blocks", () => {
    const first = "Coaliția are 187 din 234 voturi necesare la învestire.";
    const long =
      "Guvern minoritar: coaliția are 187, cu partidele de sprijin 327, din 234 voturi necesare la învestire, nu ca o promisiune.";
    const model = imageModel(input({ lines: [first, long] }));
    const result = texts(model).filter((b) => b.role === "result");
    expect(result.length).toBeGreaterThanOrEqual(3);
    expect(result[0]!.text).toBe(first);
    expect(result.map((b) => b.text).join(" ")).toBe([first, long].join(" "));
    // each block stays on the canvas width
    expect(result.every((b) => b.text.length <= 70)).toBe(true);
  });

  it("cuts result lines that would need more than four lines, ending with an ellipsis", () => {
    const model = imageModel(input({ lines: ["cuvânt ".repeat(300).trim()] }));
    const resultBlocks = texts(model).filter((b) => b.role === "result");
    expect(resultBlocks).toHaveLength(4);
    expect(resultBlocks[3]!.text.endsWith("…")).toBe(true);
  });

  it("truncates a label past 28 characters with an ellipsis, so it never takes more than 28", () => {
    expect(MAX_LABEL_LENGTH).toBe(28);
    const twenty8 = "a".repeat(28);
    const twenty9 = "b".repeat(29);
    const model = imageModel(
      input({
        seats: [
          { color: "#111111", label: twenty8, count: 1 },
          { color: "#222222", label: twenty9, count: 2 },
          { color: "#333333", label: "Alianța Dreptății și Echității Naționale Unite", count: 3 },
        ],
      }),
    );
    const labels = texts(model).map((b) => b.text);
    expect(labels).toContain(twenty8);
    expect(labels).toContain(`${"b".repeat(27)}…`);
    expect(labels).not.toContain(twenty9);
    const third = labels.find((l) => l.startsWith("Alianța"))!;
    expect(third.length).toBeLessThanOrEqual(28);
    expect(third.endsWith("…")).toBe(true);
  });

  it("counts characters, not UTF-16 units, and does not leave a space before the ellipsis", () => {
    const model = imageModel(
      input({
        seats: [
          { color: "#111111", label: "😀".repeat(30), count: 1 },
          { color: "#222222", label: `${"c".repeat(26)} ${"d".repeat(10)}`, count: 2 },
        ],
      }),
    );
    const labels = texts(model).map((b) => b.text);
    expect(labels).toContain(`${"😀".repeat(27)}…`);
    expect(labels).toContain(`${"c".repeat(26)}…`);
  });

  it("puts a label with line breaks or runs of spaces on one line of single spaces", () => {
    const model = imageModel(input({ seats: [{ color: "#111111", label: "  Unu\n\tDoi   Trei ", count: 5 }] }));
    expect(texts(model).map((b) => b.text)).toContain("Unu Doi Trei");
  });

  it("writes counts as whole non-negative numbers whatever it is given", () => {
    const model = imageModel(
      input({
        seats: [
          { color: "#111111", label: "A", count: 7.9 },
          { color: "#222222", label: "B", count: -4 },
          { color: "#333333", label: "C", count: Number.NaN },
        ],
      }),
    );
    const labels = texts(model).map((b) => b.text);
    expect(labels).toContain("7");
    expect(labels.filter((l) => l === "0")).toHaveLength(2);
  });
});

describe("imageModel: the hemicycle and the legend", () => {
  it("draws every seat of the chamber, in the order of the groups, the rest empty", () => {
    const model = imageModel(
      input({
        total: 40,
        seats: [
          { color: "#d62828", label: "Unu", count: 12, section: "Coaliție" },
          { color: "#1d4ed8", label: "Doi", count: 9, section: "Sprijin" },
        ],
      }),
    );
    const seats = seatBlocks(model);
    expect(seats).toHaveLength(40);
    expect(seats.slice(0, 12).every((s) => s.fill === "#d62828")).toBe(true);
    expect(seats.slice(12, 21).every((s) => s.fill === "#1d4ed8")).toBe(true);
    expect(seats.slice(21).every((s) => s.fill === null)).toBe(true);
  });

  it("puts the seats where the kit's hemicycle layout puts them, scaled and moved as one", () => {
    const model = imageModel(input({ total: 100, seats: [{ color: "#111111", label: "A", count: 100 }] }));
    const seats = seatBlocks(model);
    const layout = hemicycleLayout(100);
    expect(seats).toHaveLength(layout.length);
    const scale = (seats[1]!.x - seats[0]!.x) / (layout[1]!.x - layout[0]!.x);
    const dx = seats[0]!.x - layout[0]!.x * scale;
    const dy = seats[0]!.y - layout[0]!.y * scale;
    layout.forEach((seat, i) => {
      expect(seats[i]!.x).toBeCloseTo(dx + seat.x * scale, 6);
      expect(seats[i]!.y).toBeCloseTo(dy + seat.y * scale, 6);
      expect(seats[i]!.r).toBeCloseTo(seat.r * scale, 6);
    });
  });

  it("never fills more seats than the chamber has", () => {
    const model = imageModel(input({ total: 10, seats: [{ color: "#111111", label: "A", count: 50 }] }));
    expect(seatBlocks(model)).toHaveLength(10);
    expect(seatBlocks(model).every((s) => s.fill === "#111111")).toBe(true);
  });

  it("draws no seat and does not fail for a chamber of zero seats or no group", () => {
    expect(seatBlocks(imageModel(input({ total: 0 })))).toHaveLength(0);
    expect(seatBlocks(imageModel(input({ total: Number.NaN })))).toHaveLength(0);
    const empty = imageModel(input({ seats: [], lines: [] }));
    expect(seatBlocks(empty)).toHaveLength(466);
    expect(seatBlocks(empty).every((s) => s.fill === null)).toBe(true);
    expect(texts(empty).map((b) => b.text)).toEqual(["COALIȚIA: SIMULARE", FOOTER]);
  });

  it("gives each group a swatch in its colour, so colour is never the only signal: the label and the count sit beside it", () => {
    const model = imageModel(input());
    const swatches = model.blocks.filter((b) => b.kind === "rect" && b.fill === "#d62828" && b.width < 60);
    expect(swatches).toHaveLength(1);
    const swatch = swatches[0] as Extract<ImageBlock, { kind: "rect" }>;
    const label = texts(model).find((b) => b.text === "Unu")!;
    const count = texts(model).find((b) => b.text === "187")!;
    expect(label.y).toBeGreaterThan(swatch.y);
    expect(label.y).toBeLessThan(swatch.y + swatch.height + 12);
    expect(count.y).toBe(label.y);
    expect(count.align).toBe("right");
  });

  it("writes each section heading once, above its groups, and none for groups without a section", () => {
    const model = imageModel(
      input({
        seats: [
          { color: "#111111", label: "A", count: 1, section: "Coaliție" },
          { color: "#222222", label: "B", count: 2, section: "Coaliție" },
          { color: "#333333", label: "C", count: 3, section: "Sprijin" },
        ],
      }),
    );
    const all = texts(model);
    expect(all.filter((b) => b.text === "COALIȚIE")).toHaveLength(1);
    expect(all.filter((b) => b.text === "SPRIJIN")).toHaveLength(1);
    const y = (text: string) => all.find((b) => b.text === text)!.y;
    expect(y("COALIȚIE")).toBeLessThan(y("A"));
    expect(y("A")).toBeLessThan(y("B"));
    expect(y("B")).toBeLessThan(y("SPRIJIN"));
    expect(y("SPRIJIN")).toBeLessThan(y("C"));
    const plain = texts(imageModel(input({ seats: [{ color: "#111111", label: "A", count: 1 }] }))).map((b) => b.text);
    expect(plain).not.toContain("COALIȚIE");
  });

  it("keeps the legend above the result lines even with a dozen groups", () => {
    const seats = Array.from({ length: 12 }, (_, i) => ({ color: "#8e8ca8", label: `P${i}`, count: i, section: i < 6 ? "A" : "B" }));
    const model = imageModel(input({ seats }));
    const legend = texts(model).filter((b) => b.role === "label" || b.role === "count");
    const result = texts(model).find((b) => b.role === "result")!;
    expect(legend.length).toBe(24);
    expect(Math.max(...legend.map((b) => b.y))).toBeLessThan(result.y - result.size);
  });
});

describe("drawImage", () => {
  const model = imageModel(
    input({
      total: 60,
      fontFamily: '"Space Grotesk", sans-serif',
      seats: [
        { color: "#d62828", label: "Unu", count: 20, section: "Coaliție" },
        { color: "#1d4ed8", label: "Doi", count: 15, section: "Sprijin" },
      ],
    }),
  );

  it("draws every seat as a circle, the filled ones in their colours and the empty ones only outlined", () => {
    const { ctx, calls, fills } = fakeContext();
    drawImage(model, ctx);
    const arcs = calls.filter((c) => c.name === "arc");
    expect(arcs).toHaveLength(60);
    expect(arcs.every((c) => (c.args[2] as number) > 0)).toBe(true);
    // only a seat is drawn with fill(): 20 + 15 filled, the other 25 outlined
    expect(fills).toEqual([...Array<string>(20).fill("#d62828"), ...Array<string>(15).fill("#1d4ed8")]);
    expect(calls.filter((c) => c.name === "stroke").length).toBeGreaterThanOrEqual(60);
  });

  it("draws every text block, in order, in the model's font, with a width limit", () => {
    const { ctx, drawnTexts: drawn } = fakeContext();
    drawImage(model, ctx);
    const expected = texts(model);
    expect(drawn.map((d) => d.text)).toEqual(expected.map((b) => b.text));
    expected.forEach((block, i) => {
      expect(drawn[i]!.font, block.text).toBe(`${block.weight} ${block.size}px "Space Grotesk", sans-serif`);
      expect(drawn[i]!.x).toBe(block.x);
      expect(drawn[i]!.y).toBe(block.y);
      expect(drawn[i]!.maxWidth).toBe(block.maxWidth);
      expect(drawn[i]!.align).toBe(block.align);
    });
  });

  it("paints the background, the card and the swatches as rectangles and the rules as lines", () => {
    const { ctx, calls } = fakeContext();
    drawImage(model, ctx);
    const rects = model.blocks.filter((b) => b.kind === "rect");
    const lines = model.blocks.filter((b) => b.kind === "line");
    expect(calls.filter((c) => c.name === "fillRect")).toHaveLength(rects.filter((b) => b.kind === "rect" && b.fill).length);
    expect(calls.filter((c) => c.name === "strokeRect")).toHaveLength(rects.filter((b) => b.kind === "rect" && b.stroke).length);
    expect(calls.filter((c) => c.name === "lineTo")).toHaveLength(lines.length);
    expect(calls.find((c) => c.name === "fillRect")!.args).toEqual([0, 0, 1200, 630]);
  });

  it("leaves the context balanced: every save has its restore", () => {
    const { ctx, calls } = fakeContext();
    drawImage(model, ctx);
    expect(calls.filter((c) => c.name === "save")).toHaveLength(calls.filter((c) => c.name === "restore").length);
  });

  it("draws the same model twice the same way", () => {
    const a = fakeContext();
    const b = fakeContext();
    drawImage(model, a.ctx);
    drawImage(model, b.ctx);
    expect(a.calls).toEqual(b.calls);
  });
});

describe("renderCanvas", () => {
  it("sizes a canvas from the factory, draws on its 2d context and returns it", () => {
    const { ctx, calls } = fakeContext();
    const canvas = { width: 0, height: 0, getContext: vi.fn(() => ctx) } as unknown as HTMLCanvasElement;
    const result = renderCanvas(imageModel(input({ total: 20 })), () => canvas);
    expect(result).toBe(canvas);
    expect(canvas.width).toBe(1200);
    expect(canvas.height).toBe(630);
    expect(canvas.getContext).toHaveBeenCalledWith("2d");
    expect(calls.filter((c) => c.name === "arc")).toHaveLength(20);
  });

  it("returns null when the canvas has no 2d context", () => {
    const canvas = { width: 0, height: 0, getContext: () => null } as unknown as HTMLCanvasElement;
    expect(renderCanvas(imageModel(input()), () => canvas)).toBeNull();
  });
});

describe("fontFamilyOf", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads --jc-font-display from the computed style and ends with sans-serif", () => {
    const getPropertyValue = vi.fn(() => ' "Space Grotesk", Impact ');
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ getPropertyValue } as unknown as CSSStyleDeclaration);
    expect(fontFamilyOf(document.createElement("div"))).toBe('"Space Grotesk", Impact, sans-serif');
    expect(getPropertyValue).toHaveBeenCalledWith("--jc-font-display");
  });

  it("is sans-serif when the page sets no display font, or there is no element", () => {
    vi.spyOn(window, "getComputedStyle").mockReturnValue({ getPropertyValue: () => "  " } as unknown as CSSStyleDeclaration);
    expect(fontFamilyOf(document.createElement("div"))).toBe("sans-serif");
    expect(fontFamilyOf(null)).toBe("sans-serif");
  });
});

describe("downloadJpg", () => {
  const original = { create: Reflect.get(URL, "createObjectURL"), revoke: Reflect.get(URL, "revokeObjectURL") };
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    Object.assign(URL, { createObjectURL: original.create, revokeObjectURL: original.revoke });
  });

  function stubDownload() {
    const downloads: Array<{ name: string; href: string; attached: boolean }> = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ name: this.download, href: this.href, attached: this.isConnected });
    });
    const createObjectURL = vi.fn(() => "blob:fake-url");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    return { downloads, createObjectURL, revokeObjectURL };
  }

  it("asks the canvas for a JPEG at 0.92 and saves the blob under the file name", async () => {
    const stub = stubDownload();
    const blob = new Blob(["x"], { type: "image/jpeg" });
    const toBlob = vi.fn((callback: BlobCallback, _type?: string, _quality?: number) => callback(blob));
    await downloadJpg({ toBlob } as unknown as HTMLCanvasElement, "coalitie-simulare-el-2.jpg");
    expect(toBlob).toHaveBeenCalledTimes(1);
    expect(toBlob.mock.calls[0]![1]).toBe("image/jpeg");
    expect(toBlob.mock.calls[0]![2]).toBe(0.92);
    expect(stub.createObjectURL).toHaveBeenCalledWith(blob);
    expect(stub.downloads).toEqual([{ name: "coalitie-simulare-el-2.jpg", href: "blob:fake-url", attached: true }]);
    // the link does not stay in the page
    expect(document.querySelector("a[download]")).toBeNull();
  });

  it("gives the object URL back after a moment", async () => {
    vi.useFakeTimers();
    const stub = stubDownload();
    await downloadJpg({ toBlob: (callback: BlobCallback) => callback(new Blob(["x"])) } as unknown as HTMLCanvasElement, "a.jpg");
    expect(stub.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(stub.revokeObjectURL).toHaveBeenCalledWith("blob:fake-url");
  });

  it("does nothing, and still finishes, when the canvas gives no blob", async () => {
    const stub = stubDownload();
    await downloadJpg({ toBlob: (callback: BlobCallback) => callback(null) } as unknown as HTMLCanvasElement, "a.jpg");
    expect(stub.createObjectURL).not.toHaveBeenCalled();
    expect(stub.downloads).toEqual([]);
  });
});
