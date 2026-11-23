import type { CoalitionHistoryData } from "../types";

/**
 * A made-up legislature for tests and the playground. Every name is
 * fictional; none stands for a real party, person or government.
 *
 * Joint seats (deputies + senators): p1 140, p2 110, p3 85, p4 60, p5 45,
 * minorities 17, unaffiliated 7. Occupied: 332 deputies + 132 senators = 464,
 * so a majority of the joint sitting is 233. p1 + p2 = 180 + 70 = 250.
 * The array is deliberately not in seat order: the component sorts.
 */
export const istoricFixture: CoalitionHistoryData = {
  legislature: {
    id: "leg-id",
    label: "Legislatura fictivă",
    startsOn: "2020-01-10",
    endsOn: "2024-01-10",
  },
  legislatures: [
    { id: "leg-id", label: "Legislatura fictivă", startsOn: "2020-01-10", endsOn: "2024-01-10" },
    { id: "leg-old", label: "Legislatura fictivă anterioară", startsOn: "2016-01-10", endsOn: "2020-01-09" },
  ],
  date: "2022-06-15",
  seatsOccupied: { deputies: 332, senate: 132 },
  parties: [
    { id: "p3", shortName: "Trei", name: "Partidul Trei", color: "#2a9d8f", deputies: 60, senators: 25, kind: "party" },
    { id: "p5", shortName: "Cinci", name: "Partidul Cinci", color: null, deputies: 30, senators: 15, kind: "party" },
    { id: "min", shortName: "Minorități", name: "Grupul minorităților naționale", color: "#6d597a", deputies: 17, senators: 0, kind: "minorities" },
    { id: "p1", shortName: "Unu", name: "Partidul Unu", color: "#d62828", deputies: 100, senators: 40, kind: "party" },
    { id: "nea", shortName: "Neafiliați", name: "Parlamentari neafiliați", color: null, deputies: 5, senators: 2, kind: "unaffiliated" },
    { id: "p2", shortName: "Doi", name: "Partidul Doi", color: "#1d4ed8", deputies: 80, senators: 30, kind: "party" },
    { id: "p4", shortName: "Patru", name: "Partidul Patru", color: "#f4a261", deputies: 40, senators: 20, kind: "party" },
  ],
  ministries: [
    { id: "m1", name: { ro: "Ministerul Unu", en: "Ministry One" } },
    { id: "m2", name: { ro: "Ministerul Doi", en: "Ministry Two" } },
    { id: "m3", name: { ro: "Ministerul Trei", en: "Ministry Three" } },
    { id: "m4", name: { ro: "Ministerul Patru", en: "Ministry Four" } },
  ],
  technocratAllowed: false,
  governments: [
    {
      slug: "guvernul-fictiv",
      name: "Guvernul Fictiv",
      startsOn: "2021-03-01",
      endsOn: "2023-03-01",
      primeMinister: "Persoana Fictivă",
      governingPartyIds: ["p1", "p3"],
      supportPartyIds: ["p5"],
      technocratic: false,
      investiture: { date: "2021-03-01", for: 260, against: 150 },
      url: "https://example.org/guvernul-fictiv",
    },
  ],
  sources: [{ label: "Sursa fictivă", url: "https://example.org/sursa" }],
};
