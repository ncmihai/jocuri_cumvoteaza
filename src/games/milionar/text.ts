import type { Locale, Text } from "../../types";

/**
 * Every visible string of Milionarul politic, in Romanian and English.
 * Checked automatically by `src/grading.test.ts` (factual phrasing only; no grading stems)
 * and `src/copy.test.ts` (comma-below diacritics ș ț Ș Ț only).
 */
export const MONTH_NAMES: readonly Text[] = [
  { ro: "ianuarie", en: "January" },
  { ro: "februarie", en: "February" },
  { ro: "martie", en: "March" },
  { ro: "aprilie", en: "April" },
  { ro: "mai", en: "May" },
  { ro: "iunie", en: "June" },
  { ro: "iulie", en: "July" },
  { ro: "august", en: "August" },
  { ro: "septembrie", en: "September" },
  { ro: "octombrie", en: "October" },
  { ro: "noiembrie", en: "November" },
  { ro: "decembrie", en: "December" },
];

export const T = {
  title: { ro: "Milionarul politic", en: "Political Millionaire" },
  intro: {
    ro: "Zece trepte din arhivele publice ale politicii românești, cu praguri de siguranță la treapta 3 și treapta 7.",
    en: "Ten rungs from Romania's public political archives, with safety nets at rung 3 and rung 7.",
  },
  stageAlt: {
    ro: "Hemiciclu parlamentar nocturn cu pupitru central și reflectoare aurii",
    en: "Nocturnal parliamentary hemicycle with central podium and golden spotlights",
  },
  sealAlt: {
    ro: "Sigiliu parlamentar ilustrat de final de partidă",
    en: "Illustrated parliamentary end-of-run seal",
  },
  rungPill: { ro: "Treapta {step} / {total}", en: "Rung {step} / {total}" },
  ladderTitle: { ro: "Scara treptelor", en: "Rung ladder" },
  ladderCurrency: { ro: "lei", en: "lei" },
  ladderToggle: { ro: "Vezi scara celor 10 trepte", en: "View all 10 rungs" },
  safetyBadge: { ro: "Prag de siguranță", en: "Safety net" },
  life5050: { ro: "50:50", en: "50:50" },
  lifeClue: { ro: "Indiciu din arhive", en: "Archive clue" },
  lifeSwap: { ro: "Schimbă întrebarea", en: "Swap question" },
  clueHeading: { ro: "Notă din arhive", en: "Archive note" },
  walkAway: { ro: "Mă opresc la {amount}", en: "Stop at {amount}" },
  walkAwayLocked: { ro: "Oprirea se deblochează după treapta 1", en: "Stopping unlocks after rung 1" },
  finalAnswer: { ro: "Răspuns final", en: "Final answer" },
  pickHint: {
    ro: "Alege o variantă (A–D), apoi confirmă cu „Răspuns final”.",
    en: "Pick an option (A–D), then confirm with “Final answer”.",
  },
  confirmHint: {
    ro: "Apasă „Răspuns final” sau alege altă variantă.",
    en: "Press “Final answer” or pick another option.",
  },
  nextQuestion: { ro: "Următoarea întrebare", en: "Next question" },
  viewSummary: { ro: "Vezi rezumatul partidei", en: "View run summary" },
  newRun: { ro: "Partidă nouă", en: "New run" },
  revealExact: { ro: "Exact — ai trecut la {amount}", en: "Exact — reached {amount}" },
  revealTop: { ro: "Exact — ai atins pragul maxim: {amount}", en: "Exact — top rung reached: {amount}" },
  revealMismatch: { ro: "În realitate: {answer}", en: "In reality: {answer}" },
  revealWalkAway: { ro: "Te-ai oprit la {amount}", en: "Stopped at {amount}" },
  revealSafetyNet: {
    ro: "Rămâi cu pragul de siguranță: {amount}.",
    en: "You keep the safety net: {amount}.",
  },
  revealBeforeSafety: {
    ro: "Partida se încheie înainte de primul prag de siguranță.",
    en: "The run ends before the first safety net.",
  },
  sourcePrefix: { ro: "Sursă:", en: "Source:" },
  sourcesTitle: { ro: "Surse din arhive", en: "Archive sources" },
  summaryTitleCompleted: { ro: "Ai atins pragul maxim: {amount}", en: "Top rung reached: {amount}" },
  summaryTitleWalked: { ro: "Te-ai oprit la {amount}", en: "Stopped at {amount}" },
  summaryTitleStopped: { ro: "Partidă încheiată — {amount}", en: "Run ended — {amount}" },
  summaryRungs: {
    ro: "Ai parcurs {cleared} din {total} trepte.",
    en: "You cleared {cleared} of {total} rungs.",
  },
  summaryRecapTitle: { ro: "Întrebările din această partidă", en: "Questions from this run" },
  recapAnswerLabel: { ro: "Răspuns din arhive:", en: "Archive answer:" },
  recapPickedLabel: { ro: "Alegerea ta:", en: "Your pick:" },
  recapWalkedNote: { ro: "Oprire înainte de confirmare", en: "Stopped before confirming" },
  insufficientData: {
    ro: "Nu avem destule date pentru o partidă completă de 10 întrebări.",
    en: "We do not have enough records for a full 10-question run.",
  },

  // Category labels
  catPresidents: { ro: "Președinți", en: "Presidents" },
  catGovernments: { ro: "Guverne", en: "Governments" },
  catElections: { ro: "Alegeri", en: "Elections" },
  catMotions: { ro: "Moțiuni de cenzură", en: "Censure motions" },
  catParties: { ro: "Istoria partidelor", en: "Party history" },
  catBudget: { ro: "Buget de stat", en: "State budget" },
  catExtra: { ro: "Arhivă civică", en: "Civic archive" },

  // Question templates
  qPresYear: {
    ro: "Cine era Președintele României în anul {year}?",
    en: "Who was the President of Romania in {year}?",
  },
  cPresYear: {
    ro: "Perioada de decrete a acestui mandat acoperă intervalul {from}–{to}.",
    en: "The decree span for this term covers {from}–{to}.",
  },
  ePresYear: {
    ro: "{name} a semnat decretele prezidențiale în intervalul {from}–{to}.",
    en: "{name} signed presidential decrees across {from}–{to}.",
  },
  qPresInterim: {
    ro: "Cine a asigurat interimatul funcției de Președinte al României în {year}?",
    en: "Who served as acting President of Romania in {year}?",
  },
  cPresInterim: {
    ro: "Interimatul înregistrat în arhiva decretelor a avut loc în intervalul {from}–{to}.",
    en: "The acting period recorded in the decree archive ran from {from} to {to}.",
  },
  ePresInterim: {
    ro: "{name} a semnat decrete ca președinte interimar între {from} și {to}.",
    en: "{name} signed decrees as acting President between {from} and {to}.",
  },
  qGovPm: {
    ro: "Cine era prim-ministrul României în {month} {year}?",
    en: "Who was the Prime Minister of Romania in {month} {year}?",
  },
  cGovPm: {
    ro: "Cabinetul în funcție atunci a fost sprijinit la guvernare de: {parties}.",
    en: "The cabinet in office then included the governing parties: {parties}.",
  },
  cGovPmNoParties: {
    ro: "Cabinetul în funcție atunci a activat din {from} până în {to}.",
    en: "The cabinet in office then served from {from} to {to}.",
  },
  eGovPm: {
    ro: "În {month} {year} era în funcție {gov}, condus de {pm}.",
    en: "In {month} {year}, {gov} was in office, led by {pm}.",
  },
  qGovCoalition: {
    ro: "Care dintre aceste partide a făcut parte din {gov} ({year})?",
    en: "Which of these parties was part of {gov} ({year})?",
  },
  cGovCoalition: {
    ro: "Acest guvern a fost condus de {pm} și a început în {year}.",
    en: "This government was led by {pm} and took office in {year}.",
  },
  eGovCoalition: {
    ro: "{gov} ({from}–{to}) a inclus la guvernare: {parties}.",
    en: "{gov} ({from}–{to}) included in government: {parties}.",
  },
  qTenureLongest: {
    ro: "Care dintre acești prim-miniștri a avut cel mai lung mandat continuu la conducerea Guvernului?",
    en: "Which of these Prime Ministers held the longest continuous tenure in office?",
  },
  cTenureLongest: {
    ro: "Cel mai lung mandat continuu din aceste opțiuni a durat aproximativ {months} luni.",
    en: "The longest continuous tenure among these options lasted roughly {months} months.",
  },
  eTenureLongest: {
    ro: "{pm} a condus guvernul continuu între {from} și {to} ({days} zile).",
    en: "{pm} led the government continuously from {from} to {to} ({days} days).",
  },
  qPresElecFirst: {
    ro: "Cine a ieșit pe primul loc în turul 2 al alegerilor prezidențiale din {year}?",
    en: "Who finished first in the second round of Romania's {year} presidential election?",
  },
  cPresElecFirst: {
    ro: "În acel tur 2, candidatul de pe locul al doilea a fost {runnerUp} ({share}%).",
    en: "In that second round, the runner-up was {runnerUp} ({share}%).",
  },
  ePresElecFirst: {
    ro: "În turul 2 din {year}, {first} a obținut {firstShare}%, față de {runnerUp} ({runnerUpShare}%).",
    en: "In the {year} runoff, {first} took {firstShare}% against {runnerUp} ({runnerUpShare}%).",
  },
  qPresElecRunner: {
    ro: "Cine a ocupat locul al doilea în turul 2 al alegerilor prezidențiale din {year}?",
    en: "Who finished second in the second round of Romania's {year} presidential election?",
  },
  cPresElecRunner: {
    ro: "În acel scrutin, candidatul de pe primul loc a fost {first} ({share}%).",
    en: "In that runoff, the first-place candidate was {first} ({share}%).",
  },
  ePresElecRunner: {
    ro: "În turul 2 din {year}, {runnerUp} a încheiat pe locul al doilea cu {runnerUpShare}%, după {first} ({firstShare}%).",
    en: "In the {year} runoff, {runnerUp} finished second with {runnerUpShare}%, behind {first} ({firstShare}%).",
  },
  qParlTop: {
    ro: "Ce formațiune a obținut cele mai multe voturi la alegerile parlamentare din {year}?",
    en: "Which party or alliance received the most votes in Romania's {year} parliamentary election?",
  },
  cParlTop: {
    ro: "Formațiunea de pe primul loc a adunat {share}% la Camera Deputaților, urmată de {second}.",
    en: "The top list received {share}% for the Chamber of Deputies, followed by {second}.",
  },
  eParlTop: {
    ro: "La parlamentarele din {year}, {first} a fost pe primul loc cu {share}% la Camera Deputaților.",
    en: "In the {year} parliamentary election, {first} finished first with {share}% in the Chamber of Deputies.",
  },
  qMotion: {
    ro: "Ce guvern a fost demis prin moțiune de cenzură adoptată în {month} {year}?",
    en: "Which government was dismissed by an adopted censure motion in {month} {year}?",
  },
  cMotion: {
    ro: "Moțiunea a fost votată pe {date} și a adunat {votes} voturi „pentru”.",
    en: "The motion was voted on {date} and gathered {votes} votes in favour.",
  },
  cMotionNoVotes: {
    ro: "Moțiunea de cenzură a fost adoptată în ședință comună pe {date}.",
    en: "The censure motion was adopted in a joint sitting on {date}.",
  },
  eMotion: {
    ro: "{gov} (condus de {pm}) a căzut prin moțiunea de cenzură adoptată pe {date}.",
    en: "{gov} (led by {pm}) fell to the censure motion adopted on {date}.",
  },
  qPartyRenamed: {
    ro: "Ce partid a luat numele {to} în anul {year}?",
    en: "Which party took the name {to} in {year}?",
  },
  cPartyRenamed: {
    ro: "Schimbarea de nume este consemnată în arhivele politice pe {date}.",
    en: "This rename is recorded in the political party archive on {date}.",
  },
  ePartyRenamed: {
    ro: "În {year}, {from} a devenit {to}.",
    en: "In {year}, {from} became {to}.",
  },
  qPartyMerged: {
    ro: "Ce formațiune a rezultat în {year} din unirea {from}?",
    en: "Which party resulted in {year} from the union of {from}?",
  },
  qPartyAbsorbed: {
    ro: "Cu ce partid s-a unit formațiunea {from} în {year}?",
    en: "Which party absorbed or merged with {from} in {year}?",
  },
  cPartyMerged: {
    ro: "Evenimentul de fuziune este consemnat pe {date}.",
    en: "This merger event is recorded on {date}.",
  },
  ePartyMerged: {
    ro: "În {year}, {from} au format {to}.",
    en: "In {year}, {from} formed {to}.",
  },
  ePartyAbsorbed: {
    ro: "În {year}, {from} s-a unit cu {to}.",
    en: "In {year}, {from} merged into {to}.",
  },
  qPartySplit: {
    ro: "Ce formațiune s-a desprins din {from} în anul {year}?",
    en: "Which party split off from {from} in {year}?",
  },
  cPartySplit: {
    ro: "Scindarea este consemnată în arhiva formațiunilor politice pe {date}.",
    en: "This split is recorded in the political formations archive on {date}.",
  },
  ePartySplit: {
    ro: "În {year}, {to} s-a desprins din {from}.",
    en: "In {year}, {to} split off from {from}.",
  },
  qBudgetTop: {
    ro: "Dintre ministerele de resort (fără acțiunile generale ale Finanțelor), care a avut cel mai mare buget alocat în {year}?",
    en: "Among sectoral ministries (excluding Finance general actions), which had the largest allocated budget in {year}?",
  },
  cBudgetTop: {
    ro: "Bugetul acestui minister în {year} a depășit {billions} miliarde lei (toate sursele).",
    en: "This ministry's {year} budget exceeded {billions} billion lei (all sources).",
  },
  eBudgetTop: {
    ro: "În {year}, {ministry} a avut cea mai mare alocare dintre ministerele de resort: {billions} mld. lei.",
    en: "In {year}, {ministry} held the largest sectoral ministry allocation: {billions} billion lei.",
  },
  sourcePresidents: { ro: "Arhiva decretelor prezidențiale", en: "Presidential decree archive" },
  sourceGovernments: { ro: "Guvernele României", en: "Governments of Romania" },
  sourceElections: { ro: "Rezultatele alegerilor (AEP)", en: "Election results (AEP)" },
  sourceMotions: { ro: "Moțiuni parlamentare", en: "Parliamentary motions" },
  sourceParties: { ro: "Istoria formațiunilor politice", en: "History of political parties" },
  sourceBudget: { ro: "Bugetul de stat (Ministerul Finanțelor)", en: "State budget (Ministry of Finance)" },
  presentDay: { ro: "prezent", en: "present" },
} satisfies Record<string, Text>;

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/** Deterministic thousands separator (`.` in ro, `,` in en) so output does not vary across Node ICU builds. */
export function formatLei(amount: number, locale: Locale): string {
  const whole = Math.max(0, Math.round(amount));
  const sep = locale === "ro" ? "." : ",";
  const grouped = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return `${grouped} lei`;
}
