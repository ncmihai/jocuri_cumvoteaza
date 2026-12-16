import type { GameMeta } from "./types";

export const GAMES: readonly GameMeta[] = [
  {
    slug: "coalitie",
    title: { ro: "Coaliția", en: "The coalition" },
    blurb: {
      ro: "Alege partidele, vezi dacă strâng majoritatea și cum se împart ministerele.",
      en: "Pick the parties, see whether they reach a majority and how the ministries are shared out.",
    },
    minutes: 3,
    style: "board",
    since: "0.1.0",
  },
  {
    slug: "milionar",
    title: { ro: "Milionarul politic", en: "Political Millionaire" },
    blurb: {
      ro: "Zece întrebări din arhivele politicii românești, trei ajutoare și două praguri de siguranță.",
      en: "Ten questions from the Romanian politics archives, three lifelines and two safety nets.",
    },
    minutes: 3,
    style: "board",
    since: "0.2.0",
  },
];
