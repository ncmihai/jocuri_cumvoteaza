import type { Text } from "../../types";

export interface SeatParty {
  id: string;
  shortName: string;
  name: string;
  color: string | null;
  deputies: number;
  senators: number;
  kind: "party" | "minorities" | "unaffiliated";
}

export interface Legislature {
  id: string;
  label: string;
  startsOn: string;
  endsOn: string | null;
}

export interface RealGovernment {
  slug: string;
  name: string;
  startsOn: string;
  endsOn: string | null;
  primeMinister: string;
  governingPartyIds: string[];
  supportPartyIds: string[];
  /**
   * The prime minister had no party card. It does not mean no party governed: the game says "technocratic"
   * only when `governingPartyIds` is also empty, and otherwise only that the prime minister was no party member.
   */
  technocratic: boolean;
  investiture?: { date: string; for: number; against: number };
  url: string;
}

export interface CoalitionHistoryData {
  legislature: Legislature;
  legislatures: Legislature[];
  date: string;
  seatsOccupied: { deputies: number; senate: number };
  parties: SeatParty[];
  ministries: Array<{ id: string; name: Text }>;
  technocratAllowed: boolean;
  governments: RealGovernment[];
  sources: Array<{ label: string; url: string }>;
}

export interface SimList {
  id: string;
  shortName: string;
  name: string;
  color: string | null;
  /** 1 = single party. */
  allianceMembers: number;
  /** National share in percent, deputies list. */
  share: number;
  realSeats: { deputies: number; senate: number };
}

export interface CoalitionSimData {
  election: { id: string; heldOn: string; legislatureLabel: string };
  seatsTotal: { deputies: number; senate: number };
  minoritySeats: number;
  /** Lists at or above 1%; the rest are summed into one entry with id "other". */
  lists: SimList[];
  sources: Array<{ label: string; url: string }>;
  /** Parliamentary elections available as a base, newest first. */
  elections: Array<{ id: string; heldOn: string; legislatureLabel: string }>;
}
