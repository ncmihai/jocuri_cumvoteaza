import type { Text } from "../../types";

export interface SourceRef {
  label: string;
  /** Optional English source label; falls back to `label` when absent. */
  labelEn?: string;
  url: string;
}

export interface PresidentTermFact {
  id: string;
  /** Formatted full name, e.g. "Traian Băsescu". */
  name: string;
  slug: string;
  interim: boolean;
  /** Inclusive ISO dates from decree runs (first..last decree). */
  startsOn: string;
  endsOn: string;
  current?: boolean;
  pageUrl: string;
}

export interface GovernmentFact {
  id: string;
  slug: string;
  name: string;
  primeMinister: string;
  /** True for interim/acting cabinets (excluded from standard PM & tenure comparisons). */
  acting: boolean;
  startsOn: string;
  endsOn: string | null;
  /** Governing parties' shortNames (alignment === "government"), ordered alphabetically. */
  parties: string[];
  pageUrl: string;
}

export interface CensureMotionFact {
  id: string;
  title: string;
  votedOn: string;
  votesFor: number | null;
  governmentId: string;
  governmentName: string;
  primeMinister: string;
  pageUrl: string;
}

export interface PresidentialElectionFact {
  id: string;
  year: number;
  heldOn: string;
  /** Round-2 first-place candidate (annulled rounds excluded by the loader). */
  firstPlace: string;
  firstShare: number;
  runnerUp: string;
  runnerUpShare: number;
  pageUrl: string;
}

export interface ParliamentaryElectionFact {
  id: string;
  year: number;
  heldOn: string;
  /** Top lists nationally (deputies ballot), sorted by votes descending. */
  topLists: Array<{ shortName: string; share: number }>;
  pageUrl: string;
}

export interface PartyEventFact {
  id: string;
  date: string;
  eventType: "party_renamed" | "party_merged" | "party_absorbed" | "party_founded" | "party_split";
  /** Source/predecessor formation names (e.g. ["PDSR", "PSDR"] for PSD merger, ["FSN"] for PD rename). */
  fromNames: string[];
  /** Resulting/target formation names (e.g. ["PSD"], ["PD"]). */
  toNames: string[];
  title: Text;
  pageUrl: string;
}

export interface BudgetTopYearFact {
  year: number;
  /**
   * Top 6 sectoral ministries by budget credits (all_sources scope), sorted descending.
   * Excludes ordonator code 65 ("Ministerul Finanțelor – Acțiuni generale").
   */
  topMinistries: Array<{ name: string; creditsMillionLei: number }>;
  pageUrl: string;
}

export type QuestionCategory = "presidents" | "governments" | "elections" | "motions" | "parties" | "budget" | "extra";

export type QuestionTier = 1 | 2 | 3;

export interface MilionarQuestion {
  id: string;
  category: QuestionCategory;
  tier: QuestionTier;
  /** Deduplication topic key so a single run never asks two questions about the same event/year/office. */
  topicKey: string;
  prompt: Text;
  choices: [Text, Text, Text, Text];
  answerIndex: 0 | 1 | 2 | 3;
  clue: Text;
  explanation: Text;
  source: SourceRef;
}

export interface MilionarData {
  presidents: PresidentTermFact[];
  governments: GovernmentFact[];
  motions: CensureMotionFact[];
  presidentialElections: PresidentialElectionFact[];
  parliamentaryElections: ParliamentaryElectionFact[];
  partyEvents: PartyEventFact[];
  budgetYears: BudgetTopYearFact[];
  /** Optional curated/special questions merged into the generated pool (Approach 3). */
  extraQuestions?: MilionarQuestion[];
  sources: SourceRef[];
}

export interface MilionarAssets {
  stageHero: string;
  lifeline5050: string;
  lifelineArchive: string;
  lifelineSwap: string;
  sealFinish: string;
}
