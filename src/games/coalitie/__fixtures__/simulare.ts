import type { CoalitionSimData } from "../types";

/**
 * A made-up election for tests and the playground. Every name is fictional;
 * none stands for a real party, person or result.
 *
 * Shares 40 / 30 / 20 / 6 and 4 for the rest sum to 100. Deputies: 330 seats,
 * 17 of them held by the minorities, so the lists share 313; senate: 136.
 * Joint sitting: 466, a majority is 234. Real seats (deputies + senators):
 * l1 130 + 57 = 187, l2 98 + 42 = 140, l3 65 + 28 = 93, l4 20 + 9 = 29.
 * The array is deliberately not in seat order: the component sorts.
 */
export const simulareFixture: CoalitionSimData = {
  election: { id: "el-2", heldOn: "2024-12-01", legislatureLabel: "Legislatura fictivă" },
  seatsTotal: { deputies: 330, senate: 136 },
  minoritySeats: 17,
  lists: [
    { id: "l3", shortName: "Trei", name: "Partidul Trei", color: null, allianceMembers: 1, share: 20, realSeats: { deputies: 65, senate: 28 } },
    { id: "l1", shortName: "Unu", name: "Partidul Unu", color: "#d62828", allianceMembers: 1, share: 40, realSeats: { deputies: 130, senate: 57 } },
    { id: "l4", shortName: "Patru", name: "Partidul Patru", color: "#f4a261", allianceMembers: 1, share: 6, realSeats: { deputies: 20, senate: 9 } },
    { id: "l2", shortName: "Doi", name: "Partidul Doi", color: "#1d4ed8", allianceMembers: 1, share: 30, realSeats: { deputies: 98, senate: 42 } },
    { id: "other", shortName: "Altele", name: "Alte liste", color: null, allianceMembers: 1, share: 4, realSeats: { deputies: 0, senate: 0 } },
  ],
  sources: [{ label: "Sursa fictivă", url: "https://example.org/sursa-alegeri" }],
  elections: [
    { id: "el-2", heldOn: "2024-12-01", legislatureLabel: "Legislatura fictivă" },
    { id: "el-1", heldOn: "2020-12-06", legislatureLabel: "Legislatura fictivă anterioară" },
  ],
};
