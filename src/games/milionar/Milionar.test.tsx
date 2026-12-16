import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Milionar } from "./Milionar";
import type { MilionarData, MilionarQuestion, QuestionTier } from "./types";

function makeQuestion(id: string, tier: QuestionTier, answerIndex: 0 | 1 | 2 | 3 = 1): MilionarQuestion {
  return {
    id,
    category: "presidents",
    tier,
    topicKey: `topic-${id}`,
    prompt: { ro: `Întrebare ${id} despre politică?`, en: `Question ${id} about politics?` },
    choices: [
      { ro: `Opțiunea A (${id})`, en: `Option A (${id})` },
      { ro: `Opțiunea B (${id})`, en: `Option B (${id})` },
      { ro: `Opțiunea C (${id})`, en: `Option C (${id})` },
      { ro: `Opțiunea D (${id})`, en: `Option D (${id})` },
    ],
    answerIndex,
    clue: { ro: `Notă arhivă unică pentru ${id}.`, en: `Unique archive note for ${id}.` },
    explanation: { ro: `Fapt verificat pentru ${id}.`, en: `Verified fact for ${id}.` },
    source: { label: "Arhiva decretelor", labelEn: "Presidential decree archive", url: `https://cumvoteaza.ncmihai.dev/ro/presidency/presidents/${id}` },
  };
}

function makeData(t1 = 4, t2 = 5, t3 = 5): MilionarData {
  return {
    presidents: [],
    governments: [],
    motions: [],
    presidentialElections: [],
    parliamentaryElections: [],
    partyEvents: [],
    budgetYears: [],
    extraQuestions: [
      ...Array.from({ length: t1 }, (_, i) => makeQuestion(`t1-${i}`, 1, 1)),
      ...Array.from({ length: t2 }, (_, i) => makeQuestion(`t2-${i}`, 2, 1)),
      ...Array.from({ length: t3 }, (_, i) => makeQuestion(`t3-${i}`, 3, 1)),
    ],
    sources: [{ label: "CumVoteaza", url: "https://cumvoteaza.ncmihai.dev/ro" }],
  };
}

describe("Milionar component", () => {
  let errors: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    errors.mockRestore();
  });

  it("renders rung 1, stage hero WebP asset, 4 answer buttons, 3 lifelines, and 10-rung ladder", () => {
    const { container } = render(<Milionar data={makeData()} locale="ro" seed={42} />);
    expect(screen.getByText(/Treapta 1 \/ 10/)).toBeTruthy();
    expect(screen.getAllByText(/500 lei/).length).toBeGreaterThan(0);

    const hero = container.querySelector<HTMLImageElement>("img.jc-milionar-hero");
    expect(hero).not.toBeNull();
    expect(hero?.getAttribute("src")).toMatch(/^data:image\/webp;base64,/);

    const options = container.querySelectorAll("button.jc-milionar-ans");
    expect(options).toHaveLength(4);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /50:50/i }).disabled).toBe(false);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /Indiciu din arhive/i }).disabled).toBe(false);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /Schimbă întrebarea/i }).disabled).toBe(false);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /Oprirea se deblochează/i }).disabled).toBe(true);
    expect(errors).not.toHaveBeenCalled();
  });

  it("supports custom assets prop override", () => {
    const { container } = render(
      <Milionar data={makeData()} locale="ro" seed={42} assets={{ stageHero: "/custom/hero.webp" }} />,
    );
    const hero = container.querySelector("img.jc-milionar-hero");
    expect(hero?.getAttribute("src")).toBe("/custom/hero.webp");
  });

  it("picks an answer, confirms final answer, reveals explanation + source link, and advances to rung 2", async () => {
    const user = userEvent.setup();
    const { container } = render(<Milionar data={makeData()} locale="ro" seed={42} />);

    const confirmBtn = screen.getByRole<HTMLButtonElement>("button", { name: /Răspuns final/i });
    expect(confirmBtn.disabled).toBe(true);

    const options = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")];
    await user.click(options[1]!);
    expect(options[1]!.getAttribute("aria-pressed")).toBe("true");
    expect(confirmBtn.disabled).toBe(false);

    await user.click(confirmBtn);
    const status = screen.getByRole("status");
    expect(status.textContent).toMatch(/Exact — ai trecut la 500 lei/);
    expect(status.textContent).toMatch(/Fapt verificat pentru/);
    const link = within(status).getByRole("link");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    expect(options[1]!.textContent).toContain("✓");

    await user.click(screen.getByRole("button", { name: /Următoarea întrebare/i }));
    expect(screen.getByText(/Treapta 2 \/ 10/)).toBeTruthy();
  });

  it("activates 50:50, archive clue, and swap question lifelines", async () => {
    const user = userEvent.setup();
    const { container } = render(<Milionar data={makeData()} locale="ro" seed={42} />);

    const initialPrompt = container.querySelector(".jc-milionar-qtext")?.textContent;

    const life50 = screen.getByRole<HTMLButtonElement>("button", { name: /50:50/i });
    await user.click(life50);
    expect(life50.disabled).toBe(true);
    const disabledChoices = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")].filter((b) => b.disabled);
    expect(disabledChoices).toHaveLength(2);

    const lifeClue = screen.getByRole<HTMLButtonElement>("button", { name: /Indiciu din arhive/i });
    await user.click(lifeClue);
    expect(lifeClue.disabled).toBe(true);
    expect(screen.getByText(/Notă arhivă unică pentru/)).toBeTruthy();

    const lifeSwap = screen.getByRole<HTMLButtonElement>("button", { name: /Schimbă întrebarea/i });
    await user.click(lifeSwap);
    expect(lifeSwap.disabled).toBe(true);
    expect(container.querySelector(".jc-milionar-qtext")?.textContent).not.toBe(initialPrompt);
  });

  it("handles mismatch -> safety net summary -> new run, and walking away after rung 1", async () => {
    const user = userEvent.setup();
    const { container } = render(<Milionar data={makeData()} locale="ro" seed={42} />);

    // Clear rung 1
    let options = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")];
    await user.click(options[1]!);
    await user.click(screen.getByRole("button", { name: /Răspuns final/i }));
    await user.click(screen.getByRole("button", { name: /Următoarea întrebare/i }));

    // Walk away on rung 2 keeping 500 lei
    const stopBtn = screen.getByRole<HTMLButtonElement>("button", { name: /Mă opresc la 500 lei/i });
    expect(stopBtn.disabled).toBe(false);
    await user.click(stopBtn);
    expect(screen.getByRole("status").textContent).toMatch(/Te-ai oprit la 500 lei/);

    await user.click(screen.getByRole("button", { name: /Vezi rezumatul partidei/i }));
    expect(screen.getByText(/Întrebările din această partidă/)).toBeTruthy();
    expect(container.querySelector("img.jc-milionar-seal")).not.toBeNull();

    // Start new run -> back to rung 1
    await user.click(screen.getByRole("button", { name: /Partidă nouă/i }));
    expect(screen.getByText(/Treapta 1 \/ 10/)).toBeTruthy();

    // Mismatch on rung 1 -> summary shows 0 lei
    options = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")];
    await user.click(options[0]!);
    await user.click(screen.getByRole("button", { name: /Răspuns final/i }));
    expect(screen.getByRole("status").textContent).toMatch(/În realitate:/);
    await user.click(screen.getByRole("button", { name: /Vezi rezumatul partidei/i }));
    expect(screen.getByText(/Partidă încheiată — 0 lei/)).toBeTruthy();
  });

  it("renders cleanly in English (including English source labels) and shows plain notice on insufficient data", async () => {
    const user = userEvent.setup();
    const { container } = render(<Milionar data={makeData()} locale="en" seed={42} />);
    expect(screen.getByText(/Rung 1 \/ 10/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Final answer/i })).toBeTruthy();

    const options = [...container.querySelectorAll<HTMLButtonElement>("button.jc-milionar-ans")];
    await user.click(options[1]!);
    await user.click(screen.getByRole("button", { name: /Final answer/i }));
    const status = screen.getByRole("status");
    expect(status.textContent).toContain("Presidential decree archive");
    expect(status.textContent).not.toContain("Arhiva decretelor");

    render(<Milionar data={makeData(1, 1, 1)} locale="ro" seed={42} />);
    expect(screen.getByText(/Nu avem destule date/)).toBeTruthy();
    expect(errors).not.toHaveBeenCalled();
  });

  it("renders a deterministic initial question when seed is omitted so SSR matches client hydration", () => {
    const data = makeData();
    const first = render(<Milionar data={data} locale="ro" />);
    const prompt1 = first.container.querySelector(".jc-milionar-qtext")?.textContent;
    first.unmount();
    const second = render(<Milionar data={data} locale="ro" />);
    const prompt2 = second.container.querySelector(".jc-milionar-qtext")?.textContent;
    expect(prompt1).toBeTruthy();
    expect(prompt2).toBe(prompt1);
  });
});
