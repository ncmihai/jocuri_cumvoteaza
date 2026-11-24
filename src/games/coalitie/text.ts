import type { Text } from "../../types";

/**
 * Every visible string of the Coaliția screens, in Romanian and English.
 * Result lines are built from numbers only ({n}, {needed}, ...) and say what
 * the numbers are; nothing here grades a coalition, a party or the player.
 * Romanian uses the comma below (ș ț), never the cedilla.
 */
export const T = {
  // Mode Istoric: the box and the picker
  istoricTitle: { ro: "Coaliția: istoric", en: "The coalition: history" },
  istoricIntro: {
    ro: "Alege o legislatură și o zi, apoi pune partidele în coaliție. La final vezi ce s-a întâmplat în realitate.",
    en: "Pick a legislature and a day, then put parties into a coalition. At the end you see what really happened.",
  },
  pickerLegislature: { ro: "Legislatura", en: "Legislature" },
  pickerDate: { ro: "Data", en: "Date" },
  pickerRange: {
    ro: "Poți alege o zi între {from} și {to}.",
    en: "You can pick a day between {from} and {to}.",
  },
  noSeatData: {
    ro: "Nu avem date despre mandate pentru această legislatură sau dată.",
    en: "We have no seat data for this legislature or date.",
  },

  // The coalition: chips, hemicycle, headline
  coalitionTitle: { ro: "Coaliția", en: "The coalition" },
  partiesLabel: { ro: "Partide și grupuri", en: "Parties and groups" },
  partiesHelp: {
    ro: "Apasă pe un partid sau pe un grup ca să-l pui în coaliție. Apasă din nou ca să-l scoți.",
    en: "Press a party or a group to put it in the coalition. Press again to take it out.",
  },
  chipSeats: {
    ro: "deputați: {d}, senatori: {s}",
    en: "deputies: {d}, senators: {s}",
  },
  hemicycleTitle: {
    ro: "Ședința comună, mandatele coaliției",
    en: "Joint sitting, coalition seats",
  },
  nothingPicked: { ro: "Nu ai ales încă niciun partid.", en: "You have not picked any party yet." },
  headline: {
    ro: "Coaliția are {n} din {needed} voturi necesare la învestire.",
    en: "The coalition has {n} of the {needed} votes needed at the investiture.",
  },
  breakdown: {
    ro: "Deputați + senatori: {d} + {s} = {n}",
    en: "Deputies + senators: {d} + {s} = {n}",
  },
  statusMajority: { ro: "Are majoritate la învestire.", en: "Has a majority at the investiture." },
  statusNoMajority: {
    ro: "Nu are majoritate la învestire.",
    en: "Has no majority at the investiture.",
  },
  chamberDeputies: {
    ro: "Camera Deputaților: {n} din {needed} pentru majoritatea camerei.",
    en: "Chamber of Deputies: {n} of {needed} for a majority of the chamber.",
  },
  chamberSenate: {
    ro: "Senatul: {n} din {needed} pentru majoritatea camerei.",
    en: "Senate: {n} of {needed} for a majority of the chamber.",
  },

  // The cabinet
  cabinetTitle: { ro: "Cabinetul", en: "The cabinet" },
  autoAssign: { ro: "Împarte automat", en: "Share out automatically" },
  autoAssignNote: {
    ro: "Împărțirea automată folosește metoda D'Hondt pe mandatele coaliției.",
    en: "The automatic split uses the D'Hondt method on the coalition's seats.",
  },
  unassigned: { ro: "Neatribuit", en: "Unassigned" },
  technocrat: { ro: "Tehnocrat", en: "Technocrat" },
  readoutTitle: { ro: "Ministere și mandate", en: "Ministries and seats" },
  readoutParty: {
    ro: "{name}: {x}% din ministere · {y}% din mandatele coaliției",
    en: "{name}: {x}% of ministries · {y}% of the coalition's seats",
  },
  readoutTechnocrats: {
    ro: "Tehnocrați: {x}% din ministere",
    en: "Technocrats: {x}% of ministries",
  },
  readoutUnassigned: {
    ro: "Neatribuite: {n} din {total} ministere.",
    en: "Unassigned: {n} of {total} ministries.",
  },
  primeMinisterLabel: { ro: "Prim-ministrul vine din", en: "The prime minister comes from" },
  primeMinisterNone: { ro: "Nealeasă", en: "Not picked" },

  // What really happened
  revealTitle: { ro: "Ce s-a întâmplat", en: "What happened" },
  revealButton: { ro: "Arată ce s-a întâmplat", en: "Show what happened" },
  revealNone: {
    ro: "Niciun guvern înregistrat nu era în funcție la această dată.",
    en: "No recorded government was in office on this date.",
  },
  govPrimeMinister: { ro: "Prim-ministru: {name}", en: "Prime minister: {name}" },
  govPeriod: { ro: "Perioada: {from} – {to}", en: "Period: {from} – {to}" },
  govPeriodOpen: {
    ro: "Perioada: din {from}, încă în funcție",
    en: "Period: from {from}, still in office",
  },
  govParties: { ro: "Partide la guvernare: {list}", en: "Governing parties: {list}" },
  govSupport: { ro: "Sprijin în Parlament: {list}", en: "Parliamentary support: {list}" },
  moreParties: { ro: "și încă {n}", en: "and {n} more" },
  govTechnocratic: { ro: "Guvern tehnocrat.", en: "A technocratic government." },
  govInvestiture: {
    ro: "Învestitura din {date}: {for} voturi pentru, {against} împotrivă.",
    en: "Investiture on {date}: {for} votes for, {against} against.",
  },
  sourcesTitle: { ro: "Surse", en: "Sources" },
} satisfies Record<string, Text>;

/** Fills `{name}` placeholders in a string; an unknown placeholder stays as written. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });
}
