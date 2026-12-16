import { StrictMode, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Coalitie, GAMES, Milionar } from "../src";
import type { CoalitieMode, CoalitionHistoryData, CoalitionSimData, GameMeta, Locale, MilionarData } from "../src";
import "../src/kit/kit.css";
import "./playground.css";
import istoric2020 from "../data/coalitie-istoric-2020-2024.json";
import istoric2024 from "../data/coalitie-istoric-2024-2028.json";
import simulare2024 from "../data/coalitie-simulare-parl-2024.json";
import milionarSample from "../data/milionar-sample.json";

/*
 * The playground: a dev tool that runs every game of the registry on the sample files in data/.
 * It imports the package's source, not dist, and it is not part of the package or its build.
 *
 * To try a new game here, add its slug to MOUNTS below. A game with no mount is still listed.
 */

/** The page's own words, in the two languages every visible string of this package has. */
const P = {
  title: { ro: "Jocuri cumvoteaza: loc de probă", en: "Jocuri cumvoteaza: playground" },
  lead: {
    ro: "Unealtă pentru cine lucrează la jocuri: le rulează pe mostrele din data/. Nu face parte din pachet.",
    en: "A tool for people who work on the games: it runs them on the samples in data/. It is not part of the package.",
  },
  language: { ro: "Limba", en: "Language" },
  games: { ro: "Jocurile", en: "Games" },
  minutes: { ro: "{n} min", en: "{n} min" },
  noMount: {
    ro: "Jocul nu are încă un loc aici. Adaugă-l în MOUNTS, în playground/main.tsx.",
    en: "This game has no mount here yet. Add it to MOUNTS in playground/main.tsx.",
  },
  onlyHistory: {
    ro: "Aici sunt doar aceste mostre: {list}.",
    en: "Only these samples are here: {list}.",
  },
  onlyDay: {
    ro: "Fiecare mostră are o singură zi: {list}.",
    en: "Each sample holds one day: {list}.",
  },
  onlySim: {
    ro: "Aici este doar o mostră de simulare: alegerile din {date}.",
    en: "Only one simulation sample is here: the election of {date}.",
  },
} satisfies Record<string, Record<Locale, string>>;

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);
}

/** dd.mm.yyyy in Romanian, the ISO form in English: what the games do. */
function formatDate(iso: string, locale: Locale): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return parts && locale === "ro" ? `${parts[3]}.${parts[2]}.${parts[1]}` : iso;
}

// The JSON files come from the site's loaders unchanged, so they have the games' own data types.
const HISTORY_SAMPLES = [istoric2024, istoric2020] as unknown as CoalitionHistoryData[];
const SIM_SAMPLE = simulare2024 as unknown as CoalitionSimData;
const MILIONAR_SAMPLE = milionarSample as unknown as MilionarData;

/** The day the page says it is; read once, so every render agrees. */
const TODAY = new Date().toISOString().slice(0, 10);

/** What the playground has to say about a pick its samples cannot answer; the words are chosen when it is drawn, so a language switch changes them. */
type Note = "history" | "day" | "sim";

function CoalitiePlayground({ locale }: { locale: Locale }) {
  const [mode, setMode] = useState<CoalitieMode>("istoric");
  const [legislatureId, setLegislatureId] = useState(HISTORY_SAMPLES[0]!.legislature.id);
  const [note, setNote] = useState<Note | null>(null);
  const history = HISTORY_SAMPLES.find((sample) => sample.legislature.id === legislatureId) ?? HISTORY_SAMPLES[0]!;

  const samplesList = HISTORY_SAMPLES.map(
    (sample) => `${sample.legislature.label} (${formatDate(sample.date, locale)})`,
  ).join(", ");
  const noteText =
    note === "history" ? fill(P.onlyHistory[locale], { list: samplesList })
    : note === "day" ? fill(P.onlyDay[locale], { list: samplesList })
    : note === "sim" ? fill(P.onlySim[locale], { date: formatDate(SIM_SAMPLE.election.heldOn, locale) })
    : null;

  // The samples hold one day each: another legislature that has a sample is swapped in, anything else is said plainly.
  function onPick(nextId: string, date: string) {
    const sample = HISTORY_SAMPLES.find((s) => s.legislature.id === nextId);
    if (!sample) {
      setNote("history");
    } else if (nextId !== legislatureId) {
      setLegislatureId(nextId);
      setNote(null);
    } else {
      setNote(date === sample.date ? null : "day");
    }
  }

  // The one simulation sample stays; picking another election only says so.
  function onPickElection(electionId: string) {
    setNote(electionId === SIM_SAMPLE.election.id ? null : "sim");
  }

  return (
    <>
      {noteText ? (
        <p className="pg-note" role="status">
          {noteText}
        </p>
      ) : null}
      <Coalitie
        mode={mode}
        history={history}
        sim={SIM_SAMPLE}
        locale={locale}
        today={TODAY}
        onPick={onPick}
        onPickElection={onPickElection}
        onMode={setMode}
      />
    </>
  );
}

/** The games the playground can open, by registry slug. */
const MOUNTS: Record<string, (props: { locale: Locale }) => ReactNode> = {
  coalitie: CoalitiePlayground,
  milionar: ({ locale }) => <Milionar data={MILIONAR_SAMPLE} locale={locale} />,
};

function slugFromHash(): string {
  const slug = window.location.hash.replace(/^#/, "");
  return GAMES.some((game) => game.slug === slug) ? slug : (GAMES[0]?.slug ?? "");
}

function Playground() {
  const [locale, setLocale] = useState<Locale>("ro");
  const [slug, setSlug] = useState(slugFromHash);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const game: GameMeta | undefined = GAMES.find((g) => g.slug === slug);
  const Mount = game ? MOUNTS[game.slug] : undefined;

  function open(next: string) {
    window.location.hash = next;
    setSlug(next);
  }

  return (
    <div className="pg-page">
      <header className="pg-header">
        <div>
          <h1 className="pg-title">{P.title[locale]}</h1>
          <p className="pg-lead">{P.lead[locale]}</p>
        </div>
        <div className="pg-switch" role="group" aria-label={P.language[locale]}>
          {(["ro", "en"] as const).map((l) => (
            <button key={l} type="button" className="pg-button" aria-pressed={locale === l} onClick={() => setLocale(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>

      <nav aria-label={P.games[locale]}>
        <ul className="pg-bar">
          {GAMES.map((g) => (
            <li key={g.slug}>
              <button
                type="button"
                className="pg-button"
                aria-current={g.slug === slug ? "true" : undefined}
                onClick={() => open(g.slug)}
              >
                {g.title[locale]}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {game ? (
        <main>
          <p className="pg-blurb">
            {game.blurb[locale]} ({fill(P.minutes[locale], { n: String(game.minutes) })})
          </p>
          <div className="pg-stage">{Mount ? <Mount locale={locale} /> : <p className="pg-note">{P.noMount[locale]}</p>}</div>
        </main>
      ) : null}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Playground />
  </StrictMode>,
);
