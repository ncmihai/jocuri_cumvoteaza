import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "../../types";
import { istoricFixture } from "./__fixtures__/istoric";
import { CoalitieIstoric } from "./CoalitieIstoric";
import type { CoalitionHistoryData } from "./types";

/** The day the page says it is; the component never reads the clock itself. */
const TODAY = "2026-11-23";

function setup(
  overrides: Partial<CoalitionHistoryData> = {},
  locale: Locale = "ro",
  onPick: (legislatureId: string, date: string) => void = () => {},
  today: string = TODAY,
) {
  const data: CoalitionHistoryData = { ...istoricFixture, ...overrides };
  const user = userEvent.setup();
  const view = render(<CoalitieIstoric data={data} locale={locale} today={today} onPick={onPick} />);
  return { user, data, ...view };
}

const chip = (name: RegExp) => screen.getByRole("button", { name });
const ministrySelect = (name: string) => screen.getByRole("combobox", { name });

async function pressUnuAndDoi(user: ReturnType<typeof userEvent.setup>) {
  await user.click(chip(/^Unu/));
  await user.click(chip(/^Doi/));
}

afterEach(() => {
  vi.useRealTimers();
});

describe("CoalitieIstoric: parties and the joint sitting", () => {
  it("renders the chips in sortParties order, seats descending", () => {
    setup();
    const chips = screen.getAllByRole("button", { pressed: false });
    expect(chips.map((c) => c.textContent)).toEqual([
      expect.stringMatching(/^Unu/),
      expect.stringMatching(/^Doi/),
      expect.stringMatching(/^Trei/),
      expect.stringMatching(/^Patru/),
      expect.stringMatching(/^Cinci/),
      expect.stringMatching(/^Minorități/),
      expect.stringMatching(/^Neafiliați/),
    ]);
  });

  it("shows seat numbers on every chip, not only a colour", () => {
    setup();
    const unu = chip(/^Unu/);
    expect(unu.textContent).toContain("100 + 40");
    expect(unu.textContent).toContain("deputați: 100, senatori: 40");
  });

  it("starts with no party in the coalition and says so", () => {
    setup();
    expect(screen.getByText("Nu ai ales încă niciun partid.")).toBeTruthy();
    expect(screen.getByText("Coaliția are 0 din 233 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Împarte automat" })).toBeNull();
  });

  it("shows 180 + 70 = 250 against 233 and a majority for p1 and p2", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    expect(chip(/^Unu/).getAttribute("aria-pressed")).toBe("true");
    const status = screen.getByRole("status");
    expect(within(status).getByText("Coaliția are 250 din 233 voturi necesare la învestire.")).toBeTruthy();
    expect(within(status).getByText("Deputați + senatori: 180 + 70 = 250")).toBeTruthy();
    expect(within(status).getByText("Are majoritate la învestire.")).toBeTruthy();
    expect(within(status).queryByText("Nu are majoritate la învestire.")).toBeNull();
  });

  it("shows each chamber against the majority of that chamber's occupied seats", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    // 332 deputies -> 167, 132 senators -> 67
    expect(screen.getByText("Camera Deputaților: 180 din 167 pentru majoritatea camerei.")).toBeTruthy();
    expect(screen.getByText("Senatul: 70 din 67 pentru majoritatea camerei.")).toBeTruthy();
  });

  it("says plainly that there is no majority when the coalition is short", async () => {
    const { user } = setup({ seatsOccupied: { deputies: 401, senate: 99 } }); // 500 -> 251
    await pressUnuAndDoi(user);
    expect(screen.getByText("Coaliția are 250 din 251 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Nu are majoritate la învestire.")).toBeTruthy();
    expect(screen.queryByText("Are majoritate la învestire.")).toBeNull();
  });

  it("counts exactly the needed votes as a majority", async () => {
    const { user } = setup({ seatsOccupied: { deputies: 400, senate: 99 } }); // 499 -> 250
    await pressUnuAndDoi(user);
    expect(screen.getByText("Coaliția are 250 din 250 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Are majoritate la învestire.")).toBeTruthy();
  });

  it("lets the minorities chip be pressed and counts its seats", async () => {
    const { user } = setup();
    const minorities = chip(/^Minorități/);
    await user.click(minorities);
    expect(minorities.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByText("Coaliția are 17 din 233 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Deputați + senatori: 17 + 0 = 17")).toBeTruthy();
    await user.click(minorities);
    expect(minorities.getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByText("Coaliția are 0 din 233 voturi necesare la învestire.")).toBeTruthy();
  });

  it("draws the coalition on the hemicycle and names it in the label", async () => {
    const { user, container } = setup();
    await pressUnuAndDoi(user);
    const chart = screen.getByRole("img");
    expect(chart.getAttribute("aria-label")).toBe("Ședința comună, mandatele coaliției: Unu 140, Doi 110");
    expect(container.querySelectorAll("circle")).toHaveLength(464);
    expect(container.querySelectorAll("circle.jc-seat-empty")).toHaveLength(464 - 250);
  });

  it("draws a party without a colour in the neutral grey, with its name and seats still shown", async () => {
    const { user, container } = setup();
    await user.click(chip(/^Cinci/));
    expect(container.querySelector("circle")?.getAttribute("fill")).toBe("#8e8ca8");
    expect(chip(/^Cinci/).textContent).toContain("30 + 15");
  });

  it("shows English copy for the English locale", async () => {
    const { user } = setup({}, "en");
    await pressUnuAndDoi(user);
    expect(screen.getByText("The coalition has 250 of the 233 votes needed at the investiture.")).toBeTruthy();
    expect(screen.getByText("Has a majority at the investiture.")).toBeTruthy();
    expect(screen.getByText("Deputies + senators: 180 + 70 = 250")).toBeTruthy();
  });
});

describe("CoalitieIstoric: the cabinet", () => {
  it("has no Tehnocrat option when technocrats are not allowed", async () => {
    const { user } = setup({ technocratAllowed: false });
    await user.click(chip(/^Unu/));
    expect(screen.queryAllByRole("option", { name: "Tehnocrat" })).toHaveLength(0);
  });

  it("offers Tehnocrat in every ministry select and in the prime minister select when allowed", async () => {
    const { user } = setup({ technocratAllowed: true });
    await user.click(chip(/^Unu/));
    // 4 ministries + the prime minister
    expect(screen.getAllByRole("option", { name: "Tehnocrat" })).toHaveLength(5);
  });

  it("lists only coalition parties in the ministry selects", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    const options = within(ministrySelect("Ministerul Unu"))
      .getAllByRole("option")
      .map((o) => o.textContent);
    expect(options).toEqual(["Neatribuit", "Unu", "Doi"]);
  });

  it("is hidden until the coalition has a party", async () => {
    const { user } = setup();
    expect(screen.queryByRole("combobox", { name: "Ministerul Unu" })).toBeNull();
    await user.click(chip(/^Unu/));
    expect(ministrySelect("Ministerul Unu")).toBeTruthy();
    await user.click(chip(/^Unu/));
    expect(screen.queryByRole("combobox", { name: "Ministerul Unu" })).toBeNull();
  });

  it("fills every ministry select with a coalition party on Împarte automat", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    await user.click(screen.getByRole("button", { name: "Împarte automat" }));
    const values = ["Ministerul Unu", "Ministerul Doi", "Ministerul Trei", "Ministerul Patru"].map(
      (name) => (ministrySelect(name) as HTMLSelectElement).value,
    );
    // D'Hondt over 140 and 110 seats: Unu, Doi, Unu, Doi
    expect(values).toEqual(["p1", "p2", "p1", "p2"]);
  });

  it("reads each party's share of ministries next to its share of the coalition's seats", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    expect(screen.getByText("Neatribuite: 4 din 4 ministere.")).toBeTruthy();
    expect(screen.getByText("Unu: 0% din ministere · 56% din mandatele coaliției")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Împarte automat" }));
    expect(screen.getByText("Unu: 50% din ministere · 56% din mandatele coaliției")).toBeTruthy();
    expect(screen.getByText("Doi: 50% din ministere · 44% din mandatele coaliției")).toBeTruthy();
    expect(screen.queryByText(/Neatribuite/)).toBeNull();
    await user.selectOptions(ministrySelect("Ministerul Unu"), "p2");
    expect(screen.getByText("Unu: 25% din ministere · 56% din mandatele coaliției")).toBeTruthy();
    expect(screen.getByText("Doi: 75% din ministere · 44% din mandatele coaliției")).toBeTruthy();
  });

  it("counts technocrat ministries as Tehnocrați in the readout", async () => {
    const { user } = setup({ technocratAllowed: true });
    await pressUnuAndDoi(user);
    expect(screen.queryByText(/^Tehnocrați/)).toBeNull();
    await user.selectOptions(ministrySelect("Ministerul Trei"), "technocrat");
    expect(screen.getByText("Tehnocrați: 25% din ministere")).toBeTruthy();
    expect(screen.getByText("Neatribuite: 3 din 4 ministere.")).toBeTruthy();
  });

  it("drops a party's ministries and its prime minister pick when it leaves the coalition", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    await user.click(screen.getByRole("button", { name: "Împarte automat" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Prim-ministrul vine din" }), "p2");
    await user.click(chip(/^Doi/));
    expect((ministrySelect("Ministerul Doi") as HTMLSelectElement).value).toBe("");
    expect((ministrySelect("Ministerul Unu") as HTMLSelectElement).value).toBe("p1");
    expect((screen.getByRole("combobox", { name: "Prim-ministrul vine din" }) as HTMLSelectElement).value).toBe("");
    expect(screen.getByText("Unu: 50% din ministere · 100% din mandatele coaliției")).toBeTruthy();
  });

  it("lets the player pick a prime minister from the coalition parties", async () => {
    const { user } = setup();
    await pressUnuAndDoi(user);
    const select = screen.getByRole("combobox", { name: "Prim-ministrul vine din" }) as HTMLSelectElement;
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual(["Nealeasă", "Unu", "Doi"]);
    await user.selectOptions(select, "p1");
    expect(select.value).toBe("p1");
  });
});

describe("CoalitieIstoric: the picker", () => {
  it("limits the date input to the legislature", () => {
    setup();
    const date = screen.getByLabelText("Data") as HTMLInputElement;
    expect(date.type).toBe("date");
    expect(date.min).toBe("2020-01-10");
    expect(date.max).toBe("2024-01-10");
    expect(date.value).toBe("2022-06-15");
  });

  it("ends the range on the `today` prop when the legislature has no end yet, whatever the clock says", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2001, 0, 1, 12, 0, 0));
    const open = { ...istoricFixture.legislature, endsOn: null };
    setup({ legislature: open, legislatures: [open] }, "ro", () => {}, "2026-11-23");
    expect((screen.getByLabelText("Data") as HTMLInputElement).max).toBe("2026-11-23");
  });

  it("ends the range on `today` when the legislature's planned end is later, and refuses a typed day after it", () => {
    const onPick = vi.fn();
    const running = { ...istoricFixture.legislature, endsOn: "2028-12-20" };
    setup({ legislature: running, legislatures: [running], date: "2026-11-25" }, "ro", onPick, "2026-11-25");
    const date = screen.getByLabelText("Data") as HTMLInputElement;
    expect(date.max).toBe("2026-11-25");
    expect(screen.getByText("Poți alege o zi între 10.01.2020 și 25.11.2026.")).toBeTruthy();
    fireEvent.change(date, { target: { value: "2027-06-01" } });
    expect(onPick).not.toHaveBeenCalled();
    fireEvent.blur(date);
    expect(date.value).toBe("2026-11-25");
    fireEvent.change(date, { target: { value: "2026-11-24" } });
    expect(onPick).toHaveBeenCalledWith("leg-id", "2026-11-24");
  });

  it("keeps the planned end when it is already past", () => {
    setup({}, "ro", () => {}, "2026-11-25");
    expect(screen.getByText("Poți alege o zi între 10.01.2020 și 10.01.2024.")).toBeTruthy();
  });

  it("clamps a legislature change to `today` when the new legislature's planned end is later", () => {
    const onPick = vi.fn();
    const planned = { id: "leg-planned", label: "Legislatura în curs", startsOn: "2024-01-10", endsOn: "2028-12-20" };
    setup({ date: "2030-01-01", legislatures: [...istoricFixture.legislatures, planned] }, "ro", onPick, "2026-11-25");
    fireEvent.change(screen.getByLabelText("Legislatura"), { target: { value: "leg-planned" } });
    expect(onPick).toHaveBeenCalledWith("leg-planned", "2026-11-25");
  });

  it("clamps a legislature change to its first day when it has not started yet", () => {
    const onPick = vi.fn();
    const future = { id: "leg-future", label: "Legislatura viitoare", startsOn: "2027-01-10", endsOn: "2031-01-10" };
    setup({ date: "2030-01-01", legislatures: [...istoricFixture.legislatures, future] }, "ro", onPick, "2026-11-25");
    fireEvent.change(screen.getByLabelText("Legislatura"), { target: { value: "leg-future" } });
    expect(onPick).toHaveBeenCalledWith("leg-future", "2027-01-10");
  });

  it("clamps a legislature change to `today` when the new legislature has no end yet", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2001, 0, 1, 12, 0, 0));
    const onPick = vi.fn();
    const open = { id: "leg-open", label: "Legislatura în curs", startsOn: "2024-01-10", endsOn: null };
    // A date later than `today` comes from a stale page: the new legislature clamps it to `today`.
    setup({ date: "2030-01-01", legislatures: [...istoricFixture.legislatures, open] }, "ro", onPick);
    fireEvent.change(screen.getByLabelText("Legislatura"), { target: { value: "leg-open" } });
    expect(onPick).toHaveBeenCalledWith("leg-open", "2026-11-23");
  });

  it("puts the date input back to the shown day on blur when the typed day was not applied", () => {
    const onPick = vi.fn();
    setup({}, "ro", onPick);
    const date = screen.getByLabelText("Data") as HTMLInputElement;
    fireEvent.change(date, { target: { value: "2025-01-01" } });
    expect(date.value).toBe("2025-01-01");
    fireEvent.blur(date);
    expect(date.value).toBe("2022-06-15");
    fireEvent.change(date, { target: { value: "2019-12-31" } });
    fireEvent.blur(date);
    expect(date.value).toBe("2022-06-15");
    fireEvent.change(date, { target: { value: "" } });
    expect(date.value).toBe("");
    fireEvent.blur(date);
    expect(date.value).toBe("2022-06-15");
    expect(onPick).not.toHaveBeenCalled();
  });

  it("keeps a typed day on blur when it was applied", () => {
    const onPick = vi.fn();
    setup({}, "ro", onPick);
    const date = screen.getByLabelText("Data") as HTMLInputElement;
    fireEvent.change(date, { target: { value: "2022-09-01" } });
    fireEvent.blur(date);
    expect(onPick).toHaveBeenCalledWith("leg-id", "2022-09-01");
    expect(date.value).toBe("2022-09-01");
  });

  it("calls onPick with the legislature id and the new date", () => {
    const onPick = vi.fn();
    setup({}, "ro", onPick);
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "2022-09-01" } });
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith("leg-id", "2022-09-01");
  });

  it("does not call onPick for a date outside the legislature or for an unfinished date", () => {
    const onPick = vi.fn();
    setup({}, "ro", onPick);
    const date = screen.getByLabelText("Data");
    fireEvent.change(date, { target: { value: "2025-01-01" } });
    fireEvent.change(date, { target: { value: "2019-12-31" } });
    fireEvent.change(date, { target: { value: "" } });
    expect(onPick).not.toHaveBeenCalled();
  });

  it("calls onPick with the new legislature and a date inside it", async () => {
    const onPick = vi.fn();
    const { user } = setup({}, "ro", onPick);
    await user.selectOptions(screen.getByLabelText("Legislatura"), "leg-old");
    expect(onPick).toHaveBeenCalledWith("leg-old", "2020-01-09");
  });

  it("says plainly that there is no seat data and does not crash", () => {
    setup({ seatsOccupied: { deputies: 0, senate: 0 }, parties: [] });
    expect(screen.getByText("Nu avem date despre mandate pentru această legislatură sau dată.")).toBeTruthy();
    expect(screen.queryAllByRole("button", { pressed: false })).toHaveLength(0);
    expect(screen.queryByText(/voturi necesare/)).toBeNull();
    expect(screen.getByLabelText("Data")).toBeTruthy();
  });
});

describe("CoalitieIstoric: what happened", () => {
  const reveal = () => screen.getByRole("button", { name: "Arată ce s-a întâmplat" });

  it("hides the governments until the button is pressed", async () => {
    const { user } = setup();
    expect(reveal().getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText("Guvernul Fictiv")).toBeNull();
    await user.click(reveal());
    expect(reveal().getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Guvernul Fictiv")).toBeTruthy();
    await user.click(reveal());
    expect(screen.queryByText("Guvernul Fictiv")).toBeNull();
  });

  it("shows the government name as a link, its prime minister, parties, investiture and sources", async () => {
    const { user } = setup();
    await user.click(reveal());
    const link = screen.getByRole("link", { name: "Guvernul Fictiv" });
    expect(link.getAttribute("href")).toBe("https://example.org/guvernul-fictiv");
    expect(screen.getByText("Prim-ministru: Persoana Fictivă")).toBeTruthy();
    expect(screen.getByText("Partide la guvernare: Unu, Trei")).toBeTruthy();
    expect(screen.getByText("Sprijin în Parlament: Cinci")).toBeTruthy();
    expect(screen.getByText("Perioada: 01.03.2021 – 01.03.2023")).toBeTruthy();
    expect(screen.getByText("Învestitura din 01.03.2021: 260 voturi pentru, 150 împotrivă.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sursa fictivă" }).getAttribute("href")).toBe("https://example.org/sursa");
  });

  it("includes a government from its first day up to, but not including, its end day", async () => {
    for (const [date, shown] of [
      ["2021-03-01", true],
      ["2023-02-28", true],
      ["2023-03-01", false],
      ["2021-02-28", false],
      ["2023-03-02", false],
    ] as const) {
      const { user, unmount } = setup({ date });
      await user.click(reveal());
      expect(screen.queryByText("Guvernul Fictiv") !== null, date).toBe(shown);
      if (!shown) {
        expect(screen.getByText("Niciun guvern înregistrat nu era în funcție la această dată.")).toBeTruthy();
        // the sources stay, with or without a government
        expect(screen.getByRole("link", { name: "Sursa fictivă" })).toBeTruthy();
      }
      unmount();
    }
  });

  it("treats a government without an end date as still in office, whatever the clock says", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2001, 0, 1, 12, 0, 0));
    const [government] = istoricFixture.governments;
    const open = { ...government!, endsOn: null };
    const { user } = setup({ governments: [open], date: "2024-01-01" }, "ro", () => {}, "2026-11-23");
    await user.click(reveal());
    expect(screen.getByText("Guvernul Fictiv")).toBeTruthy();
    expect(screen.getByText("Perioada: din 01.03.2021, încă în funcție")).toBeTruthy();
  });

  it("lists every overlapping government", async () => {
    const [government] = istoricFixture.governments;
    const second = {
      ...government!,
      slug: "al-doilea",
      name: "Al doilea guvern fictiv",
      supportPartyIds: [],
      investiture: undefined,
      url: "https://example.org/al-doilea",
    };
    const { user } = setup({ governments: [government!, second] });
    await user.click(reveal());
    expect(screen.getByRole("link", { name: "Guvernul Fictiv" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Al doilea guvern fictiv" })).toBeTruthy();
    expect(screen.getAllByText(/^Învestitura din/)).toHaveLength(1);
  });

  it("shows only the new government on the day of a handover, and a one-day government on its day", async () => {
    const [government] = istoricFixture.governments;
    const next = {
      ...government!,
      slug: "urmatorul",
      name: "Guvernul următor",
      startsOn: "2023-03-01",
      endsOn: "2024-01-01",
      url: "https://example.org/urmatorul",
    };
    const oneDay = {
      ...government!,
      slug: "o-zi",
      name: "Guvernul de o zi",
      startsOn: "2022-02-02",
      endsOn: "2022-02-02",
      url: "https://example.org/o-zi",
    };
    const handover = setup({ governments: [government!, next, oneDay], date: "2023-03-01" });
    await handover.user.click(reveal());
    expect(screen.getByRole("link", { name: "Guvernul următor" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Guvernul Fictiv" })).toBeNull();
    handover.unmount();
    const single = setup({ governments: [government!, next, oneDay], date: "2022-02-02" });
    await single.user.click(reveal());
    expect(screen.getByRole("link", { name: "Guvernul de o zi" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Guvernul Fictiv" })).toBeTruthy();
  });

  describe("a prime minister without a party", () => {
    const [government] = istoricFixture.governments;
    const technocratic = (governingPartyIds: string[]) => ({ ...government!, technocratic: true, governingPartyIds, supportPartyIds: [] });

    it("says the government is technocratic only when no party governs", async () => {
      const { user } = setup({ governments: [technocratic([])] });
      await user.click(reveal());
      expect(screen.getByText("Guvern tehnocrat.")).toBeTruthy();
      expect(screen.queryByText("Prim-ministrul nu era membru al unui partid.")).toBeNull();
      expect(screen.queryByText(/Partide la guvernare/)).toBeNull();
    });

    it("says the same in English", async () => {
      const { user } = setup({ governments: [technocratic([])] }, "en");
      await user.click(screen.getByRole("button", { name: "Show what happened" }));
      expect(screen.getByText("Technocratic government.")).toBeTruthy();
    });

    it("says only that the prime minister had no party when parties govern", async () => {
      const { user } = setup({ governments: [technocratic(["p1", "p3"])] });
      await user.click(reveal());
      expect(screen.getByText("Partide la guvernare: Unu, Trei")).toBeTruthy();
      expect(screen.getByText("Prim-ministrul nu era membru al unui partid.")).toBeTruthy();
      expect(screen.queryByText("Guvern tehnocrat.")).toBeNull();
    });

    it("says the same in English when parties govern", async () => {
      const { user } = setup({ governments: [technocratic(["p1"])] }, "en");
      await user.click(screen.getByRole("button", { name: "Show what happened" }));
      expect(screen.getByText("The prime minister was not a party member.")).toBeTruthy();
      expect(screen.queryByText("Technocratic government.")).toBeNull();
    });

    it("says neither when the prime minister had a party", async () => {
      const { user } = setup();
      await user.click(reveal());
      expect(screen.queryByText("Guvern tehnocrat.")).toBeNull();
      expect(screen.queryByText("Prim-ministrul nu era membru al unui partid.")).toBeNull();
    });
  });

  it("names the parties it knows and counts the ids it cannot find, in Romanian", async () => {
    const [government] = istoricFixture.governments;
    const unknown = { ...government!, governingPartyIds: ["p1", "ghost-1", "p3", "ghost-2"], supportPartyIds: ["ghost-1"] };
    const { user } = setup({ governments: [unknown] });
    await user.click(reveal());
    expect(screen.getByText("Partide la guvernare: Unu, Trei și încă 2")).toBeTruthy();
    expect(screen.getByText("Sprijin în Parlament: și încă 1")).toBeTruthy();
  });

  it("counts the unknown ids in English and counts an id once", async () => {
    const [government] = istoricFixture.governments;
    const unknown = { ...government!, governingPartyIds: ["p1", "ghost", "ghost"], supportPartyIds: ["p5"] };
    const { user } = setup({ governments: [unknown] }, "en");
    await user.click(screen.getByRole("button", { name: "Show what happened" }));
    expect(screen.getByText("Governing parties: Unu and 1 more")).toBeTruthy();
    expect(screen.getByText("Parliamentary support: Cinci")).toBeTruthy();
  });

  it("forgets that it was opened when the date changes", async () => {
    const { user, rerender, data } = setup();
    await user.click(reveal());
    expect(screen.getByText("Guvernul Fictiv")).toBeTruthy();
    rerender(<CoalitieIstoric data={{ ...data, date: "2022-07-01" }} locale="ro" today={TODAY} onPick={() => {}} />);
    expect(screen.queryByText("Guvernul Fictiv")).toBeNull();
    expect(reveal().getAttribute("aria-expanded")).toBe("false");
  });
});

describe("CoalitieIstoric: the keyboard", () => {
  it("reaches every chip, select, input, button and link with Tab", async () => {
    const { user, container } = setup({ technocratAllowed: true });
    await pressUnuAndDoi(user);
    await user.click(screen.getByRole("button", { name: "Arată ce s-a întâmplat" }));
    const controls = [...container.querySelectorAll<HTMLElement>("button, select, input, a[href]")];
    // 2 selects and a date input in the picker, 7 chips, auto + 4 ministry selects + the prime
    // minister select, the reveal button, a government link and a source link
    expect(controls.length).toBeGreaterThanOrEqual(17);
    expect(controls.every((c) => c.tabIndex >= 0)).toBe(true);
    const reached = new Set<Element>();
    for (let i = 0; i < controls.length + 2; i += 1) {
      await user.tab();
      if (document.activeElement) reached.add(document.activeElement);
    }
    for (const control of controls) expect(reached.has(control), control.outerHTML.slice(0, 60)).toBe(true);
  });

  it("presses a chip with the keyboard", async () => {
    const { user } = setup();
    chip(/^Unu/).focus();
    await user.keyboard("{Enter}");
    expect(chip(/^Unu/).getAttribute("aria-pressed")).toBe("true");
    await user.keyboard(" ");
    expect(chip(/^Unu/).getAttribute("aria-pressed")).toBe("false");
  });
});

describe("CoalitieIstoric: landmarks", () => {
  it("is one region with the game's title, and the inner boxes are not landmarks", () => {
    const { container } = setup();
    expect(container.querySelector(".jc-root")).toBeTruthy();
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Coaliția: istoric" })).toBeTruthy();
  });
});

/** The entries that stand for no party of their own carry the loader's Romanian name; the page's language must win. */
const loaderNames = istoricFixture.parties.map((party) =>
  party.kind === "party" ? party : { ...party, shortName: `${party.kind} (nume din date)` },
);

describe("CoalitieIstoric: labels of the unaffiliated and the minorities", () => {
  it("shows them in Romanian from text.ts, not the loader's name", () => {
    setup({ parties: loaderNames });
    expect(chip(/^Neafiliați/)).toBeTruthy();
    expect(chip(/^Minorități/)).toBeTruthy();
    expect(screen.queryByText(/nume din date/)).toBeNull();
  });

  it("shows them in English", () => {
    setup({ parties: loaderNames }, "en");
    expect(chip(/^Unaffiliated/)).toBeTruthy();
    expect(chip(/^Minorities/)).toBeTruthy();
    expect(screen.queryByText(/nume din date/)).toBeNull();
    expect(screen.queryByText(/Neafiliați/)).toBeNull();
  });

  it("uses the same words in the cabinet, the hemicycle label and the real governments", async () => {
    const { user } = setup(
      {
        parties: loaderNames,
        governments: [{ ...istoricFixture.governments[0]!, governingPartyIds: ["p1", "min"], supportPartyIds: ["nea"] }],
      },
      "en",
    );
    await user.click(chip(/^Unaffiliated/));
    await user.click(chip(/^Minorities/));
    expect(within(ministrySelect("Ministry One")).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Unassigned",
      "Minorities",
      "Unaffiliated",
    ]);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe(
      "Joint sitting, coalition seats: Minorities 17, Unaffiliated 7",
    );
    await user.click(screen.getByRole("button", { name: "Show what happened" }));
    // 2022-06-15 sits inside the fictional government.
    expect(screen.getByText("Governing parties: Unu, Minorities")).toBeTruthy();
    expect(screen.getByText("Parliamentary support: Unaffiliated")).toBeTruthy();
  });

  it("keeps a real party's own short name in both languages", () => {
    setup({ parties: loaderNames }, "en");
    expect(chip(/^Unu/)).toBeTruthy();
  });
});

describe("CoalitieIstoric: a date with no list of ministries", () => {
  const noMinistries = { ministries: [] };

  it("says so in one plain line instead of the cabinet table, in Romanian", async () => {
    const { user } = setup(noMinistries);
    await user.click(chip(/^Unu/));
    expect(screen.getByText("Nu avem lista ministerelor pentru această dată.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Împarte automat" })).toBeNull();
    expect(screen.queryByText("Ministere și mandate")).toBeNull();
    expect(screen.queryByText(/din ministere/)).toBeNull();
  });

  it("says so in English", async () => {
    const { user } = setup(noMinistries, "en");
    await user.click(chip(/^Unu/));
    expect(screen.getByText("We do not have the list of ministries for this date.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Share out automatically" })).toBeNull();
  });

  it("shows no such line while a list of ministries exists", async () => {
    const { user } = setup();
    await user.click(chip(/^Unu/));
    expect(screen.queryByText("Nu avem lista ministerelor pentru această dată.")).toBeNull();
  });

  it("lets the player still pick the prime minister's party", async () => {
    const { user } = setup({ ...noMinistries, technocratAllowed: true });
    await pressUnuAndDoi(user);
    const prime = screen.getByRole("combobox", { name: "Prim-ministrul vine din" }) as HTMLSelectElement;
    expect(within(prime).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Nealeasă",
      "Unu",
      "Doi",
      "Tehnocrat",
    ]);
    await user.selectOptions(prime, "p2");
    expect(prime.value).toBe("p2");
  });

  it("still says nothing about the cabinet before a party is picked", () => {
    setup(noMinistries);
    expect(screen.queryByText("Nu avem lista ministerelor pentru această dată.")).toBeNull();
  });
});
