import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { Locale } from "../../types";
import { istoricFixture } from "./__fixtures__/istoric";
import { simulareFixture } from "./__fixtures__/simulare";
import { Coalitie } from "./Coalitie";
import type { CoalitieMode } from "./Coalitie";

const TODAY = "2026-11-23";

function Harness({
  start = "istoric",
  locale = "ro",
  onMode = () => {},
}: {
  start?: CoalitieMode;
  locale?: Locale;
  onMode?: (mode: CoalitieMode) => void;
}) {
  const [mode, setMode] = useState<CoalitieMode>(start);
  return (
    <Coalitie
      mode={mode}
      history={istoricFixture}
      sim={simulareFixture}
      locale={locale}
      today={TODAY}
      onPick={() => {}}
      onPickElection={() => {}}
      onMode={(next) => {
        onMode(next);
        setMode(next);
      }}
    />
  );
}

const tab = (name: string) => screen.getByRole("tab", { name });

describe("Coalitie: the mode switch", () => {
  it("has two tabs in a tablist, the current mode selected", () => {
    render(<Harness />);
    expect(screen.getByRole("tablist", { name: "Modul de joc" })).toBeTruthy();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Istoric", "Simulare"]);
    expect(tab("Istoric").getAttribute("aria-selected")).toBe("true");
    expect(tab("Simulare").getAttribute("aria-selected")).toBe("false");
  });

  it("shows only the panel of the current mode, and labels it with its tab", () => {
    render(<Harness />);
    const panel = screen.getByRole("tabpanel");
    expect(panel.getAttribute("aria-labelledby")).toBe(tab("Istoric").id);
    expect(tab("Istoric").getAttribute("aria-controls")).toBe(panel.id);
    expect(screen.getByRole("region", { name: "Coaliția: istoric" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Coaliția: simulare" })).toBeNull();
  });

  it("switches modes on a click and calls onMode with the new mode", async () => {
    const onMode = vi.fn();
    const user = userEvent.setup();
    render(<Harness onMode={onMode} />);
    await user.click(tab("Simulare"));
    expect(onMode).toHaveBeenCalledTimes(1);
    expect(onMode).toHaveBeenCalledWith("simulare");
    expect(tab("Simulare").getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("region", { name: "Coaliția: simulare" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Coaliția: istoric" })).toBeNull();
    expect(screen.getByRole("tabpanel").getAttribute("aria-labelledby")).toBe(tab("Simulare").id);
    await user.click(tab("Istoric"));
    expect(onMode).toHaveBeenLastCalledWith("istoric");
  });

  it("does not switch on its own: the mode is the parent's", async () => {
    const onMode = vi.fn();
    const user = userEvent.setup();
    render(
      <Coalitie
        mode="istoric"
        history={istoricFixture}
        sim={simulareFixture}
        locale="ro"
        today={TODAY}
        onPick={() => {}}
        onPickElection={() => {}}
        onMode={onMode}
      />,
    );
    await user.click(tab("Simulare"));
    expect(onMode).toHaveBeenCalledWith("simulare");
    expect(tab("Istoric").getAttribute("aria-selected")).toBe("true");
  });

  it("starts on Simulare when the mode says so", () => {
    render(<Harness start="simulare" />);
    expect(tab("Simulare").getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("region", { name: "Coaliția: simulare" })).toBeTruthy();
  });

  it("keeps what the player did in a mode while looking at the other one", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /^Unu/ }));
    await user.click(tab("Simulare"));
    fireEvent.change(screen.getByRole("slider", { name: "Procent: Unu" }), { target: { value: "35" } });
    await user.click(tab("Istoric"));
    expect(screen.getByRole("button", { name: /^Unu/ }).getAttribute("aria-pressed")).toBe("true");
    await user.click(tab("Simulare"));
    expect(screen.getByText("Aproximare")).toBeTruthy();
  });

  it("moves between the tabs with the arrow keys, Home and End, one tab stop for the group", async () => {
    const onMode = vi.fn();
    const user = userEvent.setup();
    render(<Harness onMode={onMode} />);
    expect(tab("Istoric").tabIndex).toBe(0);
    expect(tab("Simulare").tabIndex).toBe(-1);
    tab("Istoric").focus();
    await user.keyboard("{ArrowRight}");
    expect(onMode).toHaveBeenLastCalledWith("simulare");
    expect(document.activeElement).toBe(tab("Simulare"));
    expect(tab("Simulare").tabIndex).toBe(0);
    await user.keyboard("{ArrowRight}");
    expect(onMode).toHaveBeenLastCalledWith("istoric");
    expect(document.activeElement).toBe(tab("Istoric"));
    await user.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(tab("Simulare"));
    await user.keyboard("{Home}");
    expect(document.activeElement).toBe(tab("Istoric"));
    await user.keyboard("{End}");
    expect(document.activeElement).toBe(tab("Simulare"));
  });

  it("is in English for the English locale", () => {
    render(<Harness locale="en" />);
    expect(screen.getByRole("tablist", { name: "Game mode" })).toBeTruthy();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["History", "Simulation"]);
  });

  it("gives `today` and the picks to the history mode", () => {
    const onPick = vi.fn();
    const open = { ...istoricFixture.legislature, endsOn: null };
    render(
      <Coalitie
        mode="istoric"
        history={{ ...istoricFixture, legislature: open, legislatures: [open] }}
        sim={simulareFixture}
        locale="ro"
        today={TODAY}
        onPick={onPick}
        onPickElection={() => {}}
        onMode={() => {}}
      />,
    );
    expect((screen.getByLabelText("Data") as HTMLInputElement).max).toBe(TODAY);
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "2022-09-01" } });
    expect(onPick).toHaveBeenCalledWith("leg-id", "2022-09-01");
  });

  it("gives the election pick to the page from the simulation mode", async () => {
    const onPickElection = vi.fn();
    const user = userEvent.setup();
    render(
      <Coalitie
        mode="simulare"
        history={istoricFixture}
        sim={simulareFixture}
        locale="ro"
        today={TODAY}
        onPick={() => {}}
        onPickElection={onPickElection}
        onMode={() => {}}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Alegerile"), "el-1");
    expect(onPickElection).toHaveBeenCalledWith("el-1");
  });
});
