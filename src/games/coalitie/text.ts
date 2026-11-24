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
  partyUnaffiliated: { ro: "Neafiliați", en: "Unaffiliated" },
  partyMinorities: { ro: "Minorități", en: "Minorities" },
  nothingPicked: { ro: "Nu ai ales încă niciun partid.", en: "You have not picked any party yet." },
  onlySupporters: {
    ro: "Niciun partid în coaliție, doar susținători.",
    en: "No party in the coalition, only supporters.",
  },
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
  noMinistries: {
    ro: "Nu avem lista ministerelor pentru această dată.",
    en: "We do not have the list of ministries for this date.",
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
  govTechnocratic: { ro: "Guvern tehnocrat.", en: "Technocratic government." },
  govPrimeMinisterNoParty: {
    ro: "Prim-ministrul nu era membru al unui partid.",
    en: "The prime minister was not a party member.",
  },
  govInvestiture: {
    ro: "Învestitura din {date}: {for} voturi pentru, {against} împotrivă.",
    en: "Investiture on {date}: {for} votes for, {against} against.",
  },
  sourcesTitle: { ro: "Surse", en: "Sources" },

  // Mode Simulare: the election, the lists, the roles
  simulareTitle: { ro: "Coaliția: simulare", en: "The coalition: simulation" },
  simulareIntro: {
    ro: "Pornești de la un rezultat real. Mută procentele ca să vezi cum s-ar fi schimbat mandatele, apoi dă fiecărei liste un rol.",
    en: "You start from a real result. Move the shares to see how the seats would change, then give each list a role.",
  },
  electionLabel: { ro: "Alegerile", en: "Election" },
  simListsTitle: { ro: "Listele și procentele", en: "Lists and shares" },
  simShare: { ro: "Procent: {name}", en: "Share: {name}" },
  simAlliance: { ro: "{name}: partide în alianță", en: "{name}: parties in the alliance" },
  simThreshold: { ro: "Prag electoral: {n}%", en: "Electoral threshold: {n}%" },
  simSeatsDeputies: { ro: "{name}: deputați", en: "{name}: deputies" },
  simSeatsSenate: { ro: "{name}: senatori", en: "{name}: senators" },
  simRole: { ro: "Rol: {name}", en: "Role: {name}" },
  simRolesHelp: {
    ro: "Coaliție: partidele care formează guvernul. Sprijin: votează învestirea, fără să intre în guvern. Opoziție: restul.",
    en: "Coalition: the parties that form the government. Support: they vote for the investiture without joining the government. Opposition: the rest.",
  },
  roleCoalition: { ro: "Coaliție", en: "Coalition" },
  roleSupport: { ro: "Sprijin", en: "Support" },
  roleOpposition: { ro: "Opoziție", en: "Opposition" },
  simMinorities: { ro: "Minoritățile naționale", en: "National minorities" },
  simOtherLists: { ro: "Altele", en: "Other lists" },
  simMinoritiesSeats: {
    ro: "{n} mandate de deputat, nu se schimbă",
    en: "{n} deputy seats, these do not change",
  },
  simAddParty: { ro: "Adaugă partid nou", en: "Add a new party" },
  partyNewA: { ro: "Partid nou A", en: "New party A" },
  partyNewB: { ro: "Partid nou B", en: "New party B" },
  partyNewC: { ro: "Partid nou C", en: "New party C" },
  simBack: { ro: "Înapoi la rezultatul real", en: "Back to the real result" },
  simApprox: { ro: "Aproximare", en: "Approximation" },
  simApproxNote: {
    ro: "Mandatele sunt recalculate din procente cu metoda D'Hondt, separat pentru fiecare cameră, iar pragul electoral depinde de numărul de partide din alianță. Senatul folosește aceleași procente. Rezultatul oficial urmează regulile legii electorale și poate diferi.",
    en: "Seats are recalculated from the shares with the D'Hondt method, separately for each chamber, and the electoral threshold depends on the number of parties in the alliance. The Senate uses the same shares. The official result follows the rules of the electoral law and can differ.",
  },
  simSeatsGiven: {
    ro: "Mandate împărțite listelor: {d} din {dp} la Camera Deputaților, {s} din {sp} la Senat.",
    en: "Seats given to the lists: {d} of {dp} in the Chamber of Deputies, {s} of {sp} in the Senate.",
  },
  simHemicycleTitle: {
    ro: "Ședința comună, coaliția și sprijinul",
    en: "Joint sitting, the coalition and its support",
  },
  simMinoritySupported: {
    ro: "Guvern minoritar: coaliția are {n}, cu partidele de sprijin {w}, din {needed} voturi necesare.",
    en: "Minority government: the coalition has {n}, with the support parties {w}, of the {needed} votes needed.",
  },

  // The picture of a simulation: the button and the fixed footer drawn on it
  saveImage: { ro: "Salvează imaginea", en: "Save the image" },
  imageFooter: {
    ro: "cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real",
    en: "cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result",
  },

  // The mode switch
  tabsLabel: { ro: "Modul de joc", en: "Game mode" },
  tabIstoric: { ro: "Istoric", en: "History" },
  tabSimulare: { ro: "Simulare", en: "Simulation" },
} satisfies Record<string, Text>;

/** Fills `{name}` placeholders in a string; an unknown placeholder stays as written. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    const value = values[key];
    return value === undefined ? whole : String(value);
  });
}
