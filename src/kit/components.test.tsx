import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Box } from "./Box";
import { Hemicycle } from "./Hemicycle";

describe("Hemicycle", () => {
  const seats = [
    { color: "#d62828", label: "Alfa", count: 3 },
    { color: "#1d4ed8", label: "Beta", count: 2 },
  ];

  it("is an image whose label lists every party and its seats", () => {
    render(<Hemicycle seats={seats} total={6} title="Camera" />);
    const chart = screen.getByRole("img");
    expect(chart.tagName.toLowerCase()).toBe("svg");
    expect(chart.getAttribute("aria-label")).toBe("Camera: Alfa 3, Beta 2");
  });

  it("draws one dot per seat, party by party, and leaves the rest empty", () => {
    const { container } = render(<Hemicycle seats={seats} total={6} title="Camera" />);
    const dots = [...container.querySelectorAll("circle")];
    expect(dots).toHaveLength(6);
    expect(dots.filter((d) => d.getAttribute("fill") === "#d62828")).toHaveLength(3);
    expect(dots.filter((d) => d.getAttribute("fill") === "#1d4ed8")).toHaveLength(2);
    expect(container.querySelectorAll("circle.jc-seat-empty")).toHaveLength(1);
    // Seats are handed out from the far left: the first party sits furthest left.
    const fills = dots.map((d) => d.getAttribute("fill"));
    expect(fills.slice(0, 3)).toEqual(["#d62828", "#d62828", "#d62828"]);
  });

  it("never draws more dots than the chamber has seats", () => {
    const { container } = render(<Hemicycle seats={seats} total={4} title="Camera" />);
    expect(container.querySelectorAll("circle")).toHaveLength(4);
    expect(container.querySelectorAll("circle.jc-seat-empty")).toHaveLength(0);
  });

  it("draws a party without a colour in the neutral grey", () => {
    const { container } = render(
      <Hemicycle seats={[{ color: "", label: "Gama", count: 2 }]} total={2} title="Senat" />,
    );
    const fills = [...container.querySelectorAll("circle")].map((d) => d.getAttribute("fill"));
    expect(fills).toEqual(["#8e8ca8", "#8e8ca8"]);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Senat: Gama 2");
  });

  it("draws an empty chamber without throwing", () => {
    const { container } = render(<Hemicycle seats={[]} total={0} title="Senat" />);
    expect(container.querySelectorAll("circle")).toHaveLength(0);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe("Senat");
  });
});

describe("Box", () => {
  it("is a section named by its title, with the board look by default", () => {
    render(<Box title="Coaliția">conținut</Box>);
    const region = screen.getByRole("region", { name: "Coaliția" });
    expect(region.tagName.toLowerCase()).toBe("section");
    expect(region.className).toContain("jc-box");
    expect(region.className).toContain("jc-box--board");
    expect(screen.getByRole("heading", { level: 2, name: "Coaliția" })).toBeTruthy();
    expect(region.textContent).toContain("conținut");
  });

  it("takes the noir variant and another element", () => {
    const { container } = render(
      <Box title="Dosar" variant="noir" as="div">
        x
      </Box>,
    );
    const box = container.firstElementChild!;
    expect(box.tagName.toLowerCase()).toBe("div");
    expect(box.className).toContain("jc-box--noir");
    expect(box.className).not.toContain("jc-box--board");
  });

  it("sets the heading level", () => {
    render(
      <Box title="Mic" headingLevel={3}>
        x
      </Box>,
    );
    expect(screen.getByRole("heading", { level: 3, name: "Mic" })).toBeTruthy();
  });
});
