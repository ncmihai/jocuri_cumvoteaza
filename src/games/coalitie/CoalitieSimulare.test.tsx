import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fakeContext } from "../../kit/__fixtures__/fake-context";
import type { Locale } from "../../types";
import { simulareFixture } from "./__fixtures__/simulare";
import { CoalitieSimulare } from "./CoalitieSimulare";
import { seatsFromShares } from "./logic";
import type { CoalitionSimData } from "./types";

function setup(
  overrides: Partial<CoalitionSimData> = {},
  locale: Locale = "ro",
  onPickElection: (electionId: string) => void = () => {},
) {
  const data: CoalitionSimData = { ...simulareFixture, ...overrides };
  const user = userEvent.setup();
  const view = render(<CoalitieSimulare data={data} locale={locale} onPickElection={onPickElection} />);
  return { user, data, ...view };
}

const slider = (name: string) => screen.getByRole("slider", { name: `Procent: ${name}` }) as HTMLInputElement;
const deputies = (name: string) => screen.getByRole("spinbutton", { name: `${name}: deputați` }) as HTMLInputElement;
const senators = (name: string) => screen.getByRole("spinbutton", { name: `${name}: senatori` }) as HTMLInputElement;
const alliance = (name: string) => screen.getByRole("spinbutton", { name: `${name}: partide în alianță` }) as HTMLInputElement;
const roleRadio = (name: string, role: string) =>
  within(screen.getByRole("radiogroup", { name: `Rol: ${name}` })).getByRole("radio", { name: role });
const badge = () => screen.queryByText("Aproximare");
const moveShare = (name: string, value: number) =>
  fireEvent.change(slider(name), { target: { value: String(value) } });
const seatsOf = (name: string) => [Number(deputies(name).value), Number(senators(name).value)];

/** D'Hondt seats for the fixture's pools (330 - 17 minorities, 136), with some shares or alliances changed. */
function expectedSeats(shares: Record<string, number> = {}, alliances: Record<string, number> = {}) {
  const rows = simulareFixture.lists.map((l) => ({
    id: l.id,
    share: shares[l.id] ?? l.share,
    allianceMembers: alliances[l.id] ?? l.allianceMembers,
  }));
  return { deputies: seatsFromShares(rows, 313), senate: seatsFromShares(rows, 136) };
}

describe("CoalitieSimulare: the start", () => {
  it("shows the real seats of every list and no approximation badge", () => {
    setup();
    expect(seatsOf("Unu")).toEqual([130, 57]);
    expect(seatsOf("Doi")).toEqual([98, 42]);
    expect(seatsOf("Trei")).toEqual([65, 28]);
    expect(seatsOf("Patru")).toEqual([20, 9]);
    expect(slider("Unu").value).toBe("40");
    expect(badge()).toBeNull();
    expect(screen.queryByText(/D'Hondt/)).toBeNull();
  });

  it("shows the minorities as a fixed block with their deputies and a role", () => {
    setup();
    expect(screen.getByText("Minoritățile naționale")).toBeTruthy();
    expect(screen.getByText("17 mandate de deputat, nu se schimbă")).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Rol: Minoritățile naționale" })).toBeTruthy();
    expect(screen.queryByRole("slider", { name: /Minorit/ })).toBeNull();
  });

  it("lists the other lists as one entry that only has a share", () => {
    setup();
    expect(slider("Altele").value).toBe("4");
    expect(screen.queryByRole("spinbutton", { name: /Altele/ })).toBeNull();
    expect(screen.queryByRole("radiogroup", { name: /Altele/ })).toBeNull();
  });

  it("starts with nobody in the coalition and says so", () => {
    setup();
    expect(screen.getByText("Nu ai ales încă niciun partid.")).toBeTruthy();
    expect(screen.getByText("Coaliția are 0 din 234 voturi necesare la învestire.")).toBeTruthy();
  });

  it("says how many seats the lists share, against what the chambers give them", () => {
    setup();
    expect(
      screen.getByText("Mandate împărțite listelor: 313 din 313 la Camera Deputaților, 136 din 136 la Senat."),
    ).toBeTruthy();
  });

  it("orders the lists by the current deputies seats, the list of the rest last", () => {
    setup();
    const labelled = () =>
      screen.getAllByRole("slider").map((s) => (s as HTMLInputElement).labels?.[0]?.textContent);
    expect(labelled()).toEqual(["Procent: Unu", "Procent: Doi", "Procent: Trei", "Procent: Patru", "Procent: Altele"]);
    moveShare("Unu", 10);
    moveShare("Patru", 36);
    expect(labelled()).toEqual(["Procent: Patru", "Procent: Doi", "Procent: Trei", "Procent: Unu", "Procent: Altele"]);
  });

  it("holds the order still while a slider is dragged, so the row under the pointer does not jump away", () => {
    setup();
    const labelled = () =>
      screen.getAllByRole("slider").map((s) => (s as HTMLInputElement).labels?.[0]?.textContent);
    fireEvent.pointerDown(slider("Unu"));
    moveShare("Unu", 10);
    moveShare("Patru", 36);
    expect(labelled()).toEqual(["Procent: Unu", "Procent: Doi", "Procent: Trei", "Procent: Patru", "Procent: Altele"]);
    fireEvent.pointerUp(window);
    expect(labelled()).toEqual(["Procent: Patru", "Procent: Doi", "Procent: Trei", "Procent: Unu", "Procent: Altele"]);
  });

  it("moves in steps of 0.01, so a real two-decimal share shows as it is and raises no badge", () => {
    setup({ lists: simulareFixture.lists.map((l) => (l.id === "l1" ? { ...l, share: 22.65 } : l)) });
    expect(slider("Unu").step).toBe("0.01");
    expect(slider("Unu").value).toBe("22.65");
    expect(within(slider("Unu").closest("li")!).getByText("22,65%")).toBeTruthy();
    expect(badge()).toBeNull();
  });

  describe("the release listeners of a drag", () => {
    const RELEASES = ["pointerup", "pointercancel"];
    afterEach(() => {
      vi.restoreAllMocks();
    });
    const spy = (name: "addEventListener" | "removeEventListener") =>
      vi.spyOn(window, name).mockName(name);
    const releaseCalls = (mock: ReturnType<typeof spy>) =>
      mock.mock.calls.filter(([type]) => RELEASES.includes(type as string));
    /** Every release listener added is also removed, with the same handler. */
    function expectNoneLeft(add: ReturnType<typeof spy>, remove: ReturnType<typeof spy>) {
      const added = releaseCalls(add);
      const removed = releaseCalls(remove);
      expect(added.length).toBeGreaterThan(0);
      for (const [type, handler] of added) {
        expect(
          removed.some(([t, h]) => t === type && h === handler),
          `${String(type)} listener removed`,
        ).toBe(true);
      }
    }

    it("are removed together when pointerup fires", () => {
      setup();
      const add = spy("addEventListener");
      const remove = spy("removeEventListener");
      fireEvent.pointerDown(slider("Unu"));
      expect(releaseCalls(add).map(([type]) => type).sort()).toEqual(["pointercancel", "pointerup"]);
      fireEvent.pointerUp(window);
      expectNoneLeft(add, remove);
    });

    it("are removed together when pointercancel fires, so the pointerup one does not stay behind", () => {
      setup();
      const add = spy("addEventListener");
      const remove = spy("removeEventListener");
      fireEvent.pointerDown(slider("Unu"));
      fireEvent.pointerCancel(window);
      expectNoneLeft(add, remove);
    });

    it("do not pile up when a second drag starts before the first ended", () => {
      setup();
      const add = spy("addEventListener");
      const remove = spy("removeEventListener");
      fireEvent.pointerDown(slider("Unu"));
      fireEvent.pointerDown(slider("Doi"));
      fireEvent.pointerUp(window);
      expectNoneLeft(add, remove);
    });

    it("are removed when the game unmounts in the middle of a drag", () => {
      const { unmount } = setup();
      const add = spy("addEventListener");
      const remove = spy("removeEventListener");
      fireEvent.pointerDown(slider("Unu"));
      unmount();
      expectNoneLeft(add, remove);
    });

    it("leave the order unfrozen after pointercancel", () => {
      setup();
      const labelled = () =>
        screen.getAllByRole("slider").map((s) => (s as HTMLInputElement).labels?.[0]?.textContent);
      fireEvent.pointerDown(slider("Unu"));
      moveShare("Unu", 10);
      moveShare("Patru", 36);
      expect(labelled()[0]).toBe("Procent: Unu");
      fireEvent.pointerCancel(window);
      expect(labelled()[0]).toBe("Procent: Patru");
    });
  });

  it("shows the source links", () => {
    setup();
    expect(screen.getByRole("link", { name: "Sursa fictivă" }).getAttribute("href")).toBe(
      "https://example.org/sursa-alegeri",
    );
  });
});

describe("CoalitieSimulare: moving a share", () => {
  it("shows the approximation badge with one line on the method and recalculates every list's seats", () => {
    setup();
    moveShare("Unu", 35);
    expect(badge()).toBeTruthy();
    expect(screen.getByText(/metoda D'Hondt/)).toBeTruthy();
    const expected = expectedSeats({ l1: 35 });
    expect(seatsOf("Unu")).toEqual([expected.deputies.l1, expected.senate.l1]);
    expect(seatsOf("Doi")).toEqual([expected.deputies.l2, expected.senate.l2]);
    expect(seatsOf("Trei")).toEqual([expected.deputies.l3, expected.senate.l3]);
    expect(seatsOf("Patru")).toEqual([expected.deputies.l4, expected.senate.l4]);
    expect(seatsOf("Unu")).not.toEqual([130, 57]);
  });

  it("keeps the whole pool given out after a move", () => {
    setup();
    moveShare("Doi", 25);
    expect(
      screen.getByText("Mandate împărțite listelor: 313 din 313 la Camera Deputaților, 136 din 136 la Senat."),
    ).toBeTruthy();
  });

  it("caps at 100: with shares summing 100 a list cannot rise, its slider ends where it is", () => {
    setup();
    expect(slider("Unu").max).toBe("40");
    fireEvent.change(slider("Unu"), { target: { value: "45" } });
    expect(slider("Unu").value).toBe("40");
    expect(badge()).toBeNull();
    expect(seatsOf("Unu")).toEqual([130, 57]);
  });

  it("lets a list take only the share another list gave back", () => {
    setup();
    moveShare("Doi", 25);
    expect(slider("Unu").max).toBe("45");
    fireEvent.change(slider("Unu"), { target: { value: "90" } });
    expect(Number(slider("Unu").value)).toBeLessThanOrEqual(45);
    expect(slider("Doi").max).toBe("25");
  });

  it("writes the share next to its slider", () => {
    setup();
    expect(within(slider("Unu").closest("li")!).getByText("40%")).toBeTruthy();
    moveShare("Doi", 27.5);
    expect(within(slider("Doi").closest("li")!).getByText("27,5%")).toBeTruthy();
  });

  it("goes back to the real seats on 'Înapoi la rezultatul real' and hides the badge", async () => {
    const { user } = setup();
    moveShare("Unu", 35);
    expect(badge()).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Înapoi la rezultatul real" }));
    expect(badge()).toBeNull();
    expect(seatsOf("Unu")).toEqual([130, 57]);
    expect(seatsOf("Patru")).toEqual([20, 9]);
    expect(slider("Unu").value).toBe("40");
  });

  it("keeps the roles the player gave when it goes back to the real result", async () => {
    const { user } = setup();
    await user.click(roleRadio("Unu", "Coaliție"));
    moveShare("Doi", 25);
    await user.click(screen.getByRole("button", { name: "Înapoi la rezultatul real" }));
    expect((roleRadio("Unu", "Coaliție") as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("Coaliția are 187 din 234 voturi necesare la învestire.")).toBeTruthy();
  });
});

describe("CoalitieSimulare: alliances", () => {
  it("starts from the alliance count of the data and shows the threshold it gives", () => {
    setup();
    expect(alliance("Patru").value).toBe("1");
    expect(within(alliance("Patru").closest("li")!).getByText("Prag electoral: 5%")).toBeTruthy();
  });

  it("takes a 6% list to zero seats when it counts two parties (threshold 8), like a slider move", () => {
    setup();
    fireEvent.change(alliance("Patru"), { target: { value: "2" } });
    expect(badge()).toBeTruthy();
    expect(seatsOf("Patru")).toEqual([0, 0]);
    expect(within(alliance("Patru").closest("li")!).getByText("Prag electoral: 8%")).toBeTruthy();
    const expected = expectedSeats({}, { l4: 2 });
    expect(seatsOf("Unu")).toEqual([expected.deputies.l1, expected.senate.l1]);
    expect(seatsOf("Doi")).toEqual([expected.deputies.l2, expected.senate.l2]);
  });

  it("keeps the count between 1 and 6", () => {
    setup();
    expect(alliance("Unu").min).toBe("1");
    expect(alliance("Unu").max).toBe("6");
    fireEvent.change(alliance("Unu"), { target: { value: "9" } });
    expect(alliance("Unu").value).toBe("6");
  });
});

describe("CoalitieSimulare: typed seats", () => {
  it("replace the seats of that list and count in the outcome", async () => {
    const { user } = setup();
    fireEvent.change(deputies("Unu"), { target: { value: "100" } });
    expect(deputies("Unu").value).toBe("100");
    expect(badge()).toBeNull();
    await user.click(roleRadio("Unu", "Coaliție"));
    expect(screen.getByText("Coaliția are 157 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Deputați + senatori: 100 + 57 = 157")).toBeTruthy();
    expect(
      screen.getByText("Mandate împărțite listelor: 283 din 313 la Camera Deputaților, 136 din 136 la Senat."),
    ).toBeTruthy();
  });

  it("stay when a share moves, and only that chamber of that list is theirs", () => {
    setup();
    fireEvent.change(senators("Unu"), { target: { value: "30" } });
    moveShare("Doi", 25);
    expect(senators("Unu").value).toBe("30");
    const expected = expectedSeats({ l2: 25 });
    expect(deputies("Unu").value).toBe(String(expected.deputies.l1));
    expect(deputies("Doi").value).toBe(String(expected.deputies.l2));
  });

  it("keep their value when a share moves later, and the seats given never pass the chamber", async () => {
    const { user } = setup();
    fireEvent.change(deputies("Unu"), { target: { value: "120" } });
    moveShare("Doi", 25);
    expect(deputies("Unu").value).toBe("120");
    expect(
      screen.getByText("Mandate împărțite listelor: 313 din 313 la Camera Deputaților, 136 din 136 la Senat."),
    ).toBeTruthy();
    await user.click(roleRadio("Unu", "Coaliție"));
    await user.click(roleRadio("Patru", "Coaliție"));
    // no coalition can reach 234 from seats that do not exist: 466 seats in all, 17 held by the minorities
    const text = screen.getByText(/^Coaliția are \d+ din 234/).textContent ?? "";
    expect(Number(/\d+/.exec(text)![0])).toBeLessThanOrEqual(466 - 17);
  });

  it("stop at what the other lists leave of the chamber", () => {
    setup();
    fireEvent.change(deputies("Unu"), { target: { value: "999" } });
    expect(deputies("Unu").value).toBe("130");
    expect(deputies("Unu").max).toBe("130");
    fireEvent.change(deputies("Unu"), { target: { value: "-5" } });
    expect(deputies("Unu").value).toBe("0");
  });
});

describe("CoalitieSimulare: data without the list of the rest", () => {
  it("shows four lists and no entry of the rest when every list is at 1% or more", () => {
    setup({ lists: simulareFixture.lists.filter((l) => l.id !== "other") });
    expect(screen.getAllByRole("slider")).toHaveLength(4);
    expect(screen.queryByRole("slider", { name: "Procent: Altele" })).toBeNull();
    expect(seatsOf("Unu")).toEqual([130, 57]);
    // 96% in use: a list can rise by the 4% nobody holds
    expect(slider("Unu").max).toBe("44");
    moveShare("Unu", 44);
    expect(badge()).toBeTruthy();
    expect(
      screen.getByText("Mandate împărțite listelor: 313 din 313 la Camera Deputaților, 136 din 136 la Senat."),
    ).toBeTruthy();
  });

  it("does not crash with no list at all, and the outcome fails", async () => {
    const { user } = setup({ lists: [] });
    expect(screen.queryAllByRole("slider")).toHaveLength(0);
    expect(screen.getByText("Minoritățile naționale")).toBeTruthy();
    expect(screen.getByText("Nu ai ales încă niciun partid.")).toBeTruthy();
    expect(screen.getByText("Coaliția are 0 din 234 voturi necesare la învestire.")).toBeTruthy();
    await user.click(roleRadio("Minoritățile naționale", "Coaliție"));
    expect(screen.getByText("Coaliția are 17 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Nu are majoritate la învestire.")).toBeTruthy();
  });

  it("lets a new party take every seat when there is no other list", async () => {
    const { user } = setup({ lists: [] });
    await user.click(screen.getByRole("button", { name: "Adaugă partid nou" }));
    expect(slider("Partid nou A").max).toBe("100");
    moveShare("Partid nou A", 100);
    expect(seatsOf("Partid nou A")).toEqual([313, 136]);
    await user.click(roleRadio("Partid nou A", "Coaliție"));
    expect(screen.getByText("Are majoritate la învestire.")).toBeTruthy();
  });
});

describe("CoalitieSimulare: roles and the outcome", () => {
  it("shows the minority-supported line when the coalition is short and the support parties make up the rest", async () => {
    const { user } = setup();
    await user.click(roleRadio("Unu", "Coaliție"));
    await user.click(roleRadio("Doi", "Sprijin"));
    // 187 < 234 <= 187 + 140
    expect(
      screen.getByText("Guvern minoritar: coaliția are 187, cu partidele de sprijin 327, din 234 voturi necesare."),
    ).toBeTruthy();
    expect(screen.getByText("Coaliția are 187 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.queryByText("Are majoritate la învestire.")).toBeNull();
    expect(screen.queryByText("Nu are majoritate la învestire.")).toBeNull();
  });

  it("shows a majority, with the deputies and the senators of the coalition", async () => {
    const { user } = setup();
    await user.click(roleRadio("Unu", "Coaliție"));
    await user.click(roleRadio("Trei", "Coaliție"));
    expect(screen.getByText("Coaliția are 280 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Deputați + senatori: 195 + 85 = 280")).toBeTruthy();
    expect(screen.getByText("Are majoritate la învestire.")).toBeTruthy();
  });

  it("says plainly that a short coalition has no majority", async () => {
    const { user } = setup();
    await user.click(roleRadio("Trei", "Coaliție"));
    await user.click(roleRadio("Patru", "Coaliție"));
    expect(screen.getByText("Coaliția are 122 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Nu are majoritate la învestire.")).toBeTruthy();
  });

  it("does not count support parties when there is no coalition at all", async () => {
    const { user } = setup();
    await user.click(roleRadio("Unu", "Sprijin"));
    await user.click(roleRadio("Doi", "Sprijin"));
    expect(screen.getByText("Coaliția are 0 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Niciun partid în coaliție, doar susținători.")).toBeTruthy();
    expect(screen.queryByText("Nu ai ales încă niciun partid.")).toBeNull();
    expect(screen.queryByText(/Guvern minoritar/)).toBeNull();
  });

  it("says the same when only the minorities support and nobody is in the coalition, in English too", async () => {
    const { user } = setup({}, "en");
    expect(screen.getByText("You have not picked any party yet.")).toBeTruthy();
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Role: National minorities" })).getByRole("radio", { name: "Support" }),
    );
    expect(screen.getByText("No party in the coalition, only supporters.")).toBeTruthy();
    expect(screen.queryByText("You have not picked any party yet.")).toBeNull();
  });

  it("goes back to 'not picked yet' when the support role is taken away", async () => {
    const { user } = setup();
    await user.click(roleRadio("Unu", "Sprijin"));
    expect(screen.getByText("Niciun partid în coaliție, doar susținători.")).toBeTruthy();
    await user.click(roleRadio("Unu", "Opoziție"));
    expect(screen.getByText("Nu ai ales încă niciun partid.")).toBeTruthy();
  });

  it("leaves the coalition's own status line when a party is in the coalition and another supports", async () => {
    const { user } = setup();
    await user.click(roleRadio("Trei", "Coaliție"));
    await user.click(roleRadio("Doi", "Sprijin"));
    expect(screen.queryByText("Niciun partid în coaliție, doar susținători.")).toBeNull();
    expect(screen.queryByText("Nu ai ales încă niciun partid.")).toBeNull();
  });

  it("fails for a coalition whose list falls under the threshold, with no division by zero", async () => {
    const { user } = setup();
    await user.click(roleRadio("Patru", "Coaliție"));
    fireEvent.change(alliance("Patru"), { target: { value: "2" } });
    expect(screen.getByText("Coaliția are 0 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Nu are majoritate la învestire.")).toBeTruthy();
    expect(screen.getByText("Deputați + senatori: 0 + 0 = 0")).toBeTruthy();
  });

  it("lets the minorities take a role and counts their 17 deputies", async () => {
    const { user } = setup();
    await user.click(roleRadio("Minoritățile naționale", "Coaliție"));
    expect(screen.getByText("Coaliția are 17 din 234 voturi necesare la învestire.")).toBeTruthy();
    expect(screen.getByText("Deputați + senatori: 17 + 0 = 17")).toBeTruthy();
  });

  it("has roles as radio groups with the three roles, opposition by default", () => {
    setup();
    const group = screen.getByRole("radiogroup", { name: "Rol: Unu" });
    const radios = within(group).getAllByRole("radio") as HTMLInputElement[];
    expect(radios.map((r) => r.labels?.[0]?.textContent)).toEqual(["Coaliție", "Sprijin", "Opoziție"]);
    expect(radios.map((r) => r.checked)).toEqual([false, false, true]);
  });

  it("draws the coalition and its support on the hemicycle and names them in the label", async () => {
    const { user, container } = setup();
    await user.click(roleRadio("Unu", "Coaliție"));
    await user.click(roleRadio("Doi", "Sprijin"));
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe(
      "Ședința comună, coaliția și sprijinul: Unu 187, Doi 140",
    );
    expect(container.querySelectorAll("circle")).toHaveLength(466);
    expect(container.querySelectorAll("circle.jc-seat-empty")).toHaveLength(466 - 327);
  });

  it("draws a list without a colour in the neutral grey, its name and seats still shown", async () => {
    const { user, container } = setup();
    await user.click(roleRadio("Trei", "Coaliție"));
    expect(container.querySelector("circle")?.getAttribute("fill")).toBe("#8e8ca8");
    expect(seatsOf("Trei")).toEqual([65, 28]);
  });
});

describe("CoalitieSimulare: new parties", () => {
  it("adds Partid nou A, B, C and the button is disabled after the third", async () => {
    const { user } = setup();
    const add = screen.getByRole("button", { name: "Adaugă partid nou" }) as HTMLButtonElement;
    expect(add.disabled).toBe(false);
    await user.click(add);
    await user.click(add);
    expect(add.disabled).toBe(false);
    await user.click(add);
    expect(add.disabled).toBe(true);
    await user.click(add);
    for (const name of ["Partid nou A", "Partid nou B", "Partid nou C"]) {
      expect(slider(name).value, name).toBe("0");
    }
    expect(screen.queryByRole("slider", { name: "Procent: Partid nou D" })).toBeNull();
    expect(screen.getAllByRole("slider")).toHaveLength(5 + 3);
  });

  it("starts a new party at zero votes with no room until another list gives some back", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Adaugă partid nou" }));
    expect(slider("Partid nou A").max).toBe("0");
    moveShare("Unu", 30);
    expect(slider("Partid nou A").max).toBe("10");
    expect(badge()).toBeTruthy();
    moveShare("Partid nou A", 10);
    const rows = [
      ...simulareFixture.lists.map((l) => ({ id: l.id, share: l.id === "l1" ? 30 : l.share, allianceMembers: 1 })),
      { id: "new-a", share: 10, allianceMembers: 1 },
    ];
    const expected = seatsFromShares(rows, 313);
    expect(expected["new-a"]).toBeGreaterThan(0);
    expect(Number(deputies("Partid nou A").value)).toBe(expected["new-a"]);
    expect(Number(deputies("Unu").value)).toBe(expected.l1);
  });

  it("is taken away on 'Înapoi la rezultatul real'", async () => {
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Adaugă partid nou" }));
    await user.click(screen.getByRole("button", { name: "Înapoi la rezultatul real" }));
    expect(screen.queryByRole("slider", { name: "Procent: Partid nou A" })).toBeNull();
    expect((screen.getByRole("button", { name: "Adaugă partid nou" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("calls a new party by its English name in English", async () => {
    const { user } = setup({}, "en");
    await user.click(screen.getByRole("button", { name: "Add a new party" }));
    expect(screen.getByRole("slider", { name: "Share: New party A" })).toBeTruthy();
  });
});

describe("CoalitieSimulare: the election", () => {
  it("is a select over the elections, the current one chosen", () => {
    setup();
    const select = screen.getByLabelText("Alegerile") as HTMLSelectElement;
    expect(select.value).toBe("el-2");
    expect(within(select).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "01.12.2024 · Legislatura fictivă",
      "06.12.2020 · Legislatura fictivă anterioară",
    ]);
  });

  it("calls onPickElection with the id of the chosen election", async () => {
    const onPickElection = vi.fn();
    const { user } = setup({}, "ro", onPickElection);
    await user.selectOptions(screen.getByLabelText("Alegerile"), "el-1");
    expect(onPickElection).toHaveBeenCalledTimes(1);
    expect(onPickElection).toHaveBeenCalledWith("el-1");
  });

  it("starts again from the real result of another election", () => {
    const { rerender, data } = setup();
    moveShare("Unu", 35);
    expect(badge()).toBeTruthy();
    rerender(
      <CoalitieSimulare
        data={{ ...data, election: { id: "el-1", heldOn: "2020-12-06", legislatureLabel: "Legislatura fictivă anterioară" } }}
        locale="ro"
        onPickElection={() => {}}
      />,
    );
    expect(badge()).toBeNull();
    expect(slider("Unu").value).toBe("40");
  });

  it("still lists the current election when `elections` leaves it out", () => {
    setup({ elections: [] });
    const select = screen.getByLabelText("Alegerile") as HTMLSelectElement;
    expect(select.value).toBe("el-2");
    expect(within(select).getAllByRole("option")).toHaveLength(1);
  });
});

describe("CoalitieSimulare: English and the keyboard", () => {
  it("shows English copy for the English locale", async () => {
    const { user } = setup({}, "en");
    fireEvent.change(screen.getByRole("slider", { name: "Share: Unu" }), { target: { value: "35" } });
    expect(screen.getByText("Approximation")).toBeTruthy();
    await user.click(
      within(screen.getByRole("radiogroup", { name: "Role: Unu" })).getByRole("radio", { name: "Coalition" }),
    );
    expect(screen.getByText(/of the 234 votes needed at the investiture/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back to the real result" })).toBeTruthy();
  });

  it("reaches every slider, input, radio, select and button with Tab, each with a name", async () => {
    const { user, container } = setup();
    const controls = [...container.querySelectorAll<HTMLElement>("button, select, input, a[href]")];
    // 1 select, 5 sliders, 4 x (alliance + 2 seat inputs), 5 x 3 radios, 2 buttons, 1 link
    expect(controls.length).toBeGreaterThanOrEqual(1 + 5 + 12 + 15 + 2 + 1);
    expect(controls.every((c) => c.tabIndex >= 0)).toBe(true);
    for (const control of container.querySelectorAll<HTMLInputElement>("input")) {
      expect(control.labels?.length, control.outerHTML.slice(0, 80)).toBeGreaterThan(0);
    }
    const reached = new Set<Element>();
    for (let i = 0; i < controls.length + 2; i += 1) {
      await user.tab();
      if (document.activeElement) reached.add(document.activeElement);
    }
    // Radios of one group share a tab stop: the others are reached with the arrow keys.
    const radios = controls.filter((c) => (c as HTMLInputElement).type === "radio");
    for (const control of controls.filter((c) => !radios.includes(c))) {
      expect(reached.has(control), control.outerHTML.slice(0, 60)).toBe(true);
    }
  });

  it("changes a role with the arrow keys on a radio group", async () => {
    const { user } = setup();
    roleRadio("Unu", "Opoziție").focus();
    await user.keyboard("{ArrowUp}");
    expect((roleRadio("Unu", "Sprijin") as HTMLInputElement).checked).toBe(true);
  });

  it("is one region with the game's title, and the inner boxes are not landmarks", () => {
    const { container } = setup();
    expect(container.querySelector(".jc-root")).toBeTruthy();
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Coaliția: simulare" })).toBeTruthy();
  });
});

describe("CoalitieSimulare: saving the image", () => {
  const original = { create: Reflect.get(URL, "createObjectURL"), revoke: Reflect.get(URL, "revokeObjectURL") };
  afterEach(() => {
    vi.restoreAllMocks();
    Object.assign(URL, { createObjectURL: original.create, revokeObjectURL: original.revoke });
  });

  /** jsdom has no canvas: a fake 2d context, a canvas that hands over its blob when the test says so, a download that is only recorded. */
  function stubBrowser(options: { context?: boolean } = {}) {
    const fake = fakeContext();
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation((() =>
      options.context === false ? null : fake.ctx) as never);
    const waiting: BlobCallback[] = [];
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, "toBlob")
      .mockImplementation((callback: BlobCallback) => void waiting.push(callback));
    const downloads: Array<{ name: string; href: string }> = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ name: this.download, href: this.href });
    });
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:fake"), revokeObjectURL: vi.fn() });
    return { fake, toBlob, downloads, waiting, hand: () => waiting.shift()!(new Blob(["jpg"], { type: "image/jpeg" })) };
  }
  const saveButton = (name = "Salvează imaginea") => screen.getByRole("button", { name }) as HTMLButtonElement;

  it("has a button that says what it does, in both languages", () => {
    setup();
    expect(saveButton().disabled).toBe(false);
    setup({}, "en");
    expect(screen.getByRole("button", { name: "Save the image" })).toBeTruthy();
  });

  it("draws every seat, the coalition and its support, the outcome and the footer, and downloads a JPG named after the election", async () => {
    const browser = stubBrowser();
    const { user } = setup();
    await user.click(roleRadio("Unu", "Coaliție"));
    await user.click(roleRadio("Doi", "Sprijin"));
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalledTimes(1));
    expect(browser.toBlob.mock.calls[0]![1]).toBe("image/jpeg");
    browser.hand();
    await waitFor(() => expect(browser.downloads).toHaveLength(1));
    expect(browser.downloads[0]).toEqual({ name: "coalitie-simulare-el-2.jpg", href: "blob:fake" });

    expect(browser.fake.calls.filter((c) => c.name === "arc")).toHaveLength(466);
    const drawn = browser.fake.drawnTexts.map((d) => d.text);
    const status =
      "Guvern minoritar: coaliția are 187, cu partidele de sprijin 327, din 234 voturi necesare.";
    const headline = "Coaliția are 187 din 234 voturi necesare la învestire.";
    const known = [
      "COALIȚIA: SIMULARE",
      "COALIȚIE",
      "Unu",
      "187",
      "SPRIJIN",
      "Doi",
      "140",
      "cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real",
    ];
    for (const text of known) expect(drawn, text).toContain(text);
    // nothing else but the outcome, in its own words
    expect(drawn.filter((text) => !known.includes(text)).join(" ")).toBe(`${headline} ${status}`);
    // a list in opposition is not drawn
    expect(drawn).not.toContain("Trei");
    expect(drawn).not.toContain("Patru");
  });

  it("keeps the button disabled while it draws and saves, and enables it again after", async () => {
    const browser = stubBrowser();
    const { user } = setup();
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalledTimes(1));
    expect(saveButton().disabled).toBe(true);
    await user.click(saveButton());
    expect(browser.toBlob).toHaveBeenCalledTimes(1);
    browser.hand();
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    expect(browser.downloads).toHaveLength(1);
  });

  it("is in English with the English footer", async () => {
    const browser = stubBrowser();
    const { user } = setup({}, "en");
    await user.click(screen.getByRole("button", { name: "Save the image" }));
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalled());
    const drawn = browser.fake.drawnTexts.map((d) => d.text);
    expect(drawn).toContain("THE COALITION: SIMULATION");
    expect(drawn).toContain("cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result");
    expect(drawn).toContain("You have not picked any party yet.");
  });

  it("with nobody chosen draws the empty hemicycle and the line that says so", async () => {
    const browser = stubBrowser();
    const { user } = setup();
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalled());
    expect(browser.fake.calls.filter((c) => c.name === "arc")).toHaveLength(466);
    expect(browser.fake.drawnTexts.map((d) => d.text)).toEqual([
      "COALIȚIA: SIMULARE",
      "Coaliția are 0 din 234 voturi necesare la învestire.",
      "Nu ai ales încă niciun partid.",
      "cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real",
    ]);
  });

  it("draws a party added by the player under its own name", async () => {
    const browser = stubBrowser();
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Adaugă partid nou" }));
    await user.click(roleRadio("Partid nou A", "Coaliție"));
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalled());
    const drawn = browser.fake.drawnTexts.map((d) => d.text);
    expect(drawn).toContain("Partid nou A");
  });

  it("writes only characters a file name can hold, and the font family of the page", async () => {
    const browser = stubBrowser();
    const { user, container } = renderWithElection("a/b c?d", "Space Grotesk");
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalled());
    browser.hand();
    await waitFor(() => expect(browser.downloads).toHaveLength(1));
    expect(browser.downloads[0]!.name).toBe("coalitie-simulare-a-b-c-d.jpg");
    expect(browser.fake.drawnTexts[0]!.font).toContain("Space Grotesk");
    expect(browser.fake.drawnTexts[0]!.font.endsWith(", sans-serif")).toBe(true);
    expect(container.querySelector(".jc-root")).toBeTruthy();
  });

  it("does nothing, and the button works again, when the browser gives no canvas context", async () => {
    const browser = stubBrowser({ context: false });
    const { user } = setup();
    await user.click(saveButton());
    await waitFor(() => expect(saveButton().disabled).toBe(false));
    expect(browser.toBlob).not.toHaveBeenCalled();
    expect(browser.downloads).toEqual([]);
  });

  it("does not fail when the game is closed before the file is ready", async () => {
    const browser = stubBrowser();
    const { user, unmount } = setup();
    await user.click(saveButton());
    await waitFor(() => expect(browser.toBlob).toHaveBeenCalled());
    unmount();
    expect(() => browser.hand()).not.toThrow();
  });
});

/** Renders the game for an election with this id, on a page that sets this display font. */
function renderWithElection(electionId: string, font: string) {
  const user = userEvent.setup();
  const data: CoalitionSimData = { ...simulareFixture, election: { ...simulareFixture.election, id: electionId } };
  const view = render(
    <div style={{ "--jc-font-display": font } as React.CSSProperties}>
      <CoalitieSimulare data={data} locale="ro" onPickElection={() => {}} />
    </div>,
  );
  return { user, ...view };
}

describe("CoalitieSimulare: labels of the other lists", () => {
  /** The loader's Romanian name for the rest; the page's language must win. */
  const renamed = simulareFixture.lists.map((list) =>
    list.id === "other" ? { ...list, shortName: "Rest (nume din date)", name: "Rest (nume din date)" } : list,
  );

  it("shows the entry in Romanian from text.ts, not the loader's name", () => {
    setup({ lists: renamed });
    expect(slider("Altele").value).toBe("4");
    expect(screen.queryByText(/nume din date/)).toBeNull();
  });

  it("shows the entry in English", () => {
    setup({ lists: renamed }, "en");
    expect((screen.getByRole("slider", { name: "Share: Other lists" }) as HTMLInputElement).value).toBe("4");
    expect(screen.queryByText(/nume din date/)).toBeNull();
    expect(screen.queryByText("Altele")).toBeNull();
  });

  it("shows the minorities block in English", () => {
    setup({}, "en");
    expect(screen.getByText("National minorities")).toBeTruthy();
    expect(screen.getByText("17 deputy seats, these do not change")).toBeTruthy();
    expect(screen.getByRole("radiogroup", { name: "Role: National minorities" })).toBeTruthy();
  });
});
