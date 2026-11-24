import { useId, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { Box } from "../../kit/Box";
import { Hemicycle } from "../../kit/Hemicycle";
import { partyColor } from "../../kit/color";
import type { Locale, Text } from "../../types";
import { autoAssign, investitureOutcome, majorityOf, sortParties } from "./logic";
import type { Role } from "./logic";
import { fill, T } from "./text";
import type { CoalitionHistoryData, Legislature, SeatParty } from "./types";

export interface CoalitieIstoricProps {
  data: CoalitionHistoryData;
  locale: Locale;
  /**
   * Today as an ISO date (yyyy-mm-dd), given by the page so server and browser agree.
   * It caps every legislature: no day after it can be picked, whatever the legislature's planned end.
   */
  today: string;
  /** The player chose another legislature or day. The site navigates; the playground swaps fixtures. */
  onPick: (legislatureId: string, date: string) => void;
}

/** Value of a ministry or prime minister select that stands for "a technocrat". */
const TECHNOCRAT = "technocrat";

/** Seats a party holds in the joint sitting. */
function jointSeats(party: SeatParty): number {
  return party.deputies + party.senators;
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/**
 * Last day the player may pick: the earlier of the legislature's end and today, the
 * same rule as the site. A running legislature carries its planned end, which is in
 * the future and has no data. One that has not started has only its first day.
 */
function lastDay(legislature: Legislature, today: string): string {
  const last = legislature.endsOn !== null && legislature.endsOn < today ? legislature.endsOn : today;
  return last < legislature.startsOn ? legislature.startsOn : last;
}

function clampDate(date: string, legislature: Legislature, today: string): string {
  if (date < legislature.startsOn) return legislature.startsOn;
  const last = lastDay(legislature, today);
  return date > last ? last : date;
}

/** dd.mm.yyyy in Romanian; the ISO form, which cannot be misread, in English. */
function formatDate(iso: string, locale: Locale): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts || locale !== "ro") return iso;
  return `${parts[3]}.${parts[2]}.${parts[1]}`;
}

function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0;
}

/**
 * Mode Istoric: pick a legislature and a day, build a coalition from the real
 * seat counts, share out the ministries, pick a prime minister, then see which
 * governments really held office that day. The game computes; it never grades.
 */
export function CoalitieIstoric(props: CoalitieIstoricProps) {
  // Another legislature means other parties: start the picks again.
  return <IstoricGame key={props.data.legislature.id} {...props} />;
}

function IstoricGame({ data, locale, today, onPick }: CoalitieIstoricProps) {
  const t = (text: Text) => text[locale];
  // The entries that stand for no party of their own are named by id/kind in the page's language, never by the loader's Romanian name.
  const labelOf = (party: SeatParty): string =>
    party.kind === "unaffiliated" ? t(T.partyUnaffiliated) : party.kind === "minorities" ? t(T.partyMinorities) : party.shortName;
  const uid = useId();
  const [picked, setPicked] = useState<string[]>([]);
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [prime, setPrime] = useState("");
  const [revealedFor, setRevealedFor] = useState<string | null>(null);
  // The date input keeps what the player types; it follows `data.date` when that changes.
  const [draft, setDraft] = useState(data.date);
  const [seenDate, setSeenDate] = useState(data.date);
  if (seenDate !== data.date) {
    setSeenDate(data.date);
    setDraft(data.date);
  }

  const sorted = useMemo(() => sortParties(data.parties, jointSeats), [data.parties]);
  const total = data.seatsOccupied.deputies + data.seatsOccupied.senate;
  const hasSeatData = total > 0 && sorted.length > 0;

  // The coalition, in the same order as the chips.
  const coalition = sorted.filter((party) => picked.includes(party.id));
  const coalitionIds = new Set(coalition.map((party) => party.id));
  const seatsOf: Record<string, number> = {};
  const roles: Record<string, Role> = {};
  for (const party of sorted) seatsOf[party.id] = jointSeats(party);
  for (const party of coalition) roles[party.id] = "coalition";
  const investiture = investitureOutcome(seatsOf, roles, total);
  const coalitionDeputies = coalition.reduce((sum, party) => sum + party.deputies, 0);
  const coalitionSenators = coalition.reduce((sum, party) => sum + party.senators, 0);

  // A pick that no longer fits (its party left the coalition) counts as empty.
  const validOwner = (value: string | undefined): string => {
    if (value === undefined) return "";
    if (value === TECHNOCRAT) return data.technocratAllowed ? TECHNOCRAT : "";
    return coalitionIds.has(value) ? value : "";
  };
  const ownerOf = (ministryId: string) => validOwner(owners[ministryId]);
  const ministryCount = data.ministries.length;
  const ministriesBy: Record<string, number> = {};
  let unassigned = 0;
  for (const ministry of data.ministries) {
    const owner = ownerOf(ministry.id);
    if (owner === "") unassigned += 1;
    else ministriesBy[owner] = (ministriesBy[owner] ?? 0) + 1;
  }

  const min = data.legislature.startsOn;
  const max = lastDay(data.legislature, today);
  const legislatures = data.legislatures.some((l) => l.id === data.legislature.id)
    ? data.legislatures
    : [data.legislature, ...data.legislatures];

  const revealKey = `${data.legislature.id}|${data.date}`;
  const revealed = revealedFor === revealKey;
  // A government holds office from its first day up to, but not including, its end day: on a handover day only the new one counts.
  const governments = data.governments
    .filter(
      (g) =>
        g.startsOn <= data.date && (g.endsOn === null || data.date < g.endsOn || g.startsOn === g.endsOn),
    )
    .sort((a, b) => (a.startsOn < b.startsOn ? -1 : a.startsOn > b.startsOn ? 1 : a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  // The names of the parties we know, in seat order, then a plain count of the ids we cannot find.
  const namesOf = (ids: string[]) => {
    const wanted = new Set(ids);
    const known = sortParties(
      data.parties.filter((party) => wanted.has(party.id)),
      jointSeats,
    );
    const missing = wanted.size - known.length;
    const names = known.map(labelOf).join(", ");
    return missing > 0 ? [names, fill(t(T.moreParties), { n: missing })].filter(Boolean).join(" ") : names;
  };

  function toggleParty(id: string) {
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  function shareOut() {
    const coalitionSeats: Record<string, number> = {};
    for (const party of coalition) coalitionSeats[party.id] = jointSeats(party);
    setOwners(
      autoAssign(
        data.ministries.map((m) => m.id),
        coalitionSeats,
      ),
    );
  }

  function changeLegislature(event: ChangeEvent<HTMLSelectElement>) {
    const next = data.legislatures.find((l) => l.id === event.target.value);
    if (next) onPick(next.id, clampDate(data.date, next, today));
  }

  function changeDate(event: ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;
    setDraft(value);
    // Only a whole day inside the legislature goes on: a half-typed year is not a choice.
    if (isIsoDate(value) && value >= min && value <= max) onPick(data.legislature.id, value);
  }

  // A day that was typed but not taken (out of range, half typed) must not stay on screen as if it were.
  function leaveDate() {
    if (!(isIsoDate(draft) && draft >= min && draft <= max)) setDraft(data.date);
  }

  const primeValue = validOwner(prime === "" ? undefined : prime);

  return (
    <div className="jc-root">
      <Box as="section" title={t(T.istoricTitle)} headingLevel={2}>
        <p>{t(T.istoricIntro)}</p>

        <div className="jc-picker">
          <div className="jc-fieldgroup">
            <label className="jc-label" htmlFor={`${uid}-legislature`}>
              {t(T.pickerLegislature)}
            </label>
            <select
              id={`${uid}-legislature`}
              className="jc-field"
              value={data.legislature.id}
              onChange={changeLegislature}
            >
              {legislatures.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div className="jc-fieldgroup">
            <label className="jc-label" htmlFor={`${uid}-date`}>
              {t(T.pickerDate)}
            </label>
            <input
              id={`${uid}-date`}
              className="jc-field"
              type="date"
              min={min}
              max={max}
              value={draft}
              onChange={changeDate}
              onBlur={leaveDate}
              aria-describedby={`${uid}-range`}
            />
          </div>
        </div>
        <p id={`${uid}-range`} className="jc-muted">
          {fill(t(T.pickerRange), { from: formatDate(min, locale), to: formatDate(max, locale) })}
        </p>

        {hasSeatData ? (
          <>
            <Box as="div" title={t(T.coalitionTitle)} headingLevel={3}>
              <p id={`${uid}-parties`} className="jc-label">
                {t(T.partiesLabel)}
              </p>
              <p className="jc-muted">{t(T.partiesHelp)}</p>
              <div className="jc-row jc-chips" role="group" aria-labelledby={`${uid}-parties`}>
                {sorted.map((party) => (
                  <button
                    key={party.id}
                    type="button"
                    className="jc-chip"
                    aria-pressed={coalitionIds.has(party.id)}
                    onClick={() => toggleParty(party.id)}
                  >
                    <span
                      className="jc-chip-swatch"
                      style={{ background: partyColor(party.color) }}
                      aria-hidden="true"
                    />
                    <span className="jc-chip-name">{labelOf(party)}</span>
                    <span className="jc-chip-seats" aria-hidden="true">
                      {party.deputies} + {party.senators}
                    </span>
                    <span className="jc-sr-only">
                      {fill(t(T.chipSeats), { d: party.deputies, s: party.senators })}
                    </span>
                  </button>
                ))}
              </div>

              <Hemicycle
                title={t(T.hemicycleTitle)}
                total={total}
                seats={coalition.map((party) => ({
                  color: partyColor(party.color),
                  label: labelOf(party),
                  count: jointSeats(party),
                }))}
              />

              <div role="status" className="jc-result">
                <p className="jc-headline">
                  {fill(t(T.headline), { n: investiture.coalition, needed: investiture.needed })}
                </p>
                <p className="jc-muted">
                  {fill(t(T.breakdown), {
                    d: coalitionDeputies,
                    s: coalitionSenators,
                    n: investiture.coalition,
                  })}
                </p>
                {coalition.length === 0 ? (
                  <p className="jc-status">{t(T.nothingPicked)}</p>
                ) : (
                  <p className="jc-status">
                    {investiture.outcome === "majority" ? t(T.statusMajority) : t(T.statusNoMajority)}
                  </p>
                )}
                <p className="jc-muted">
                  {fill(t(T.chamberDeputies), {
                    n: coalitionDeputies,
                    needed: majorityOf(data.seatsOccupied.deputies),
                  })}
                </p>
                <p className="jc-muted">
                  {fill(t(T.chamberSenate), {
                    n: coalitionSenators,
                    needed: majorityOf(data.seatsOccupied.senate),
                  })}
                </p>
              </div>
            </Box>

            {coalition.length > 0 ? (
              <Box as="div" title={t(T.cabinetTitle)} headingLevel={3}>
                {ministryCount > 0 ? (
                  <>
                    <div className="jc-row">
                      <button type="button" className="jc-button" onClick={shareOut}>
                        {t(T.autoAssign)}
                      </button>
                      <span className="jc-muted">{t(T.autoAssignNote)}</span>
                    </div>

                    <div className="jc-grid">
                      {data.ministries.map((ministry) => (
                        <div key={ministry.id} className="jc-fieldgroup">
                          <label className="jc-label" htmlFor={`${uid}-ministry-${ministry.id}`}>
                            {t(ministry.name)}
                          </label>
                          <select
                            id={`${uid}-ministry-${ministry.id}`}
                            className="jc-field"
                            value={ownerOf(ministry.id)}
                            onChange={(event) =>
                              setOwners((current) => ({ ...current, [ministry.id]: event.target.value }))
                            }
                          >
                            <option value="">{t(T.unassigned)}</option>
                            {coalition.map((party) => (
                              <option key={party.id} value={party.id}>
                                {labelOf(party)}
                              </option>
                            ))}
                            {data.technocratAllowed ? <option value={TECHNOCRAT}>{t(T.technocrat)}</option> : null}
                          </select>
                        </div>
                      ))}
                    </div>

                    <h4 className="jc-heading jc-subheading">{t(T.readoutTitle)}</h4>
                    <ul className="jc-list">
                      {coalition.map((party) => (
                        <li key={party.id} className="jc-item">
                          {fill(t(T.readoutParty), {
                            name: labelOf(party),
                            x: percent(ministriesBy[party.id] ?? 0, ministryCount),
                            y: percent(jointSeats(party), investiture.coalition),
                          })}
                        </li>
                      ))}
                      {ministriesBy[TECHNOCRAT] ? (
                        <li className="jc-item">
                          {fill(t(T.readoutTechnocrats), {
                            x: percent(ministriesBy[TECHNOCRAT], ministryCount),
                          })}
                        </li>
                      ) : null}
                      {unassigned > 0 ? (
                        <li className="jc-item">
                          {fill(t(T.readoutUnassigned), { n: unassigned, total: ministryCount })}
                        </li>
                      ) : null}
                    </ul>
                  </>
                ) : (
                  <p className="jc-status">{t(T.noMinistries)}</p>
                )}

                <div className="jc-fieldgroup jc-prime">
                  <label className="jc-label" htmlFor={`${uid}-prime`}>
                    {t(T.primeMinisterLabel)}
                  </label>
                  <select
                    id={`${uid}-prime`}
                    className="jc-field"
                    value={primeValue}
                    onChange={(event) => setPrime(event.target.value)}
                  >
                    <option value="">{t(T.primeMinisterNone)}</option>
                    {coalition.map((party) => (
                      <option key={party.id} value={party.id}>
                        {labelOf(party)}
                      </option>
                    ))}
                    {data.technocratAllowed ? <option value={TECHNOCRAT}>{t(T.technocrat)}</option> : null}
                  </select>
                </div>
              </Box>
            ) : null}
          </>
        ) : (
          <p className="jc-status">{t(T.noSeatData)}</p>
        )}

        <Box as="div" title={t(T.revealTitle)} headingLevel={3}>
          <button
            type="button"
            className="jc-button"
            aria-expanded={revealed}
            aria-controls={revealed ? `${uid}-reveal` : undefined}
            onClick={() => setRevealedFor(revealed ? null : revealKey)}
          >
            {t(T.revealButton)}
          </button>
          {revealed ? (
            <div id={`${uid}-reveal`}>
              {governments.length === 0 ? (
                <p>{t(T.revealNone)}</p>
              ) : (
                <ul className="jc-list">
                  {governments.map((government) => {
                    const governing = namesOf(government.governingPartyIds);
                    const support = namesOf(government.supportPartyIds);
                    return (
                      <li key={government.slug} className="jc-item">
                        <h4 className="jc-heading jc-subheading">
                          <a className="jc-link" href={government.url} rel="noopener noreferrer">
                            {government.name}
                          </a>
                        </h4>
                        <p className="jc-muted">
                          {fill(t(T.govPrimeMinister), { name: government.primeMinister })}
                        </p>
                        <p className="jc-muted">
                          {government.endsOn === null
                            ? fill(t(T.govPeriodOpen), { from: formatDate(government.startsOn, locale) })
                            : fill(t(T.govPeriod), {
                                from: formatDate(government.startsOn, locale),
                                to: formatDate(government.endsOn, locale),
                              })}
                        </p>
                        {governing ? (
                          <p className="jc-muted">{fill(t(T.govParties), { list: governing })}</p>
                        ) : null}
                        {support ? <p className="jc-muted">{fill(t(T.govSupport), { list: support })}</p> : null}
                        {government.technocratic ? (
                          <p className="jc-muted">
                            {t(government.governingPartyIds.length === 0 ? T.govTechnocratic : T.govPrimeMinisterNoParty)}
                          </p>
                        ) : null}
                        {government.investiture ? (
                          <p className="jc-muted">
                            {fill(t(T.govInvestiture), {
                              date: formatDate(government.investiture.date, locale),
                              for: government.investiture.for,
                              against: government.investiture.against,
                            })}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
              {data.sources.length > 0 ? (
                <>
                  <h4 className="jc-heading jc-subheading">{t(T.sourcesTitle)}</h4>
                  <ul className="jc-list">
                    {data.sources.map((source) => (
                      <li key={source.url} className="jc-item">
                        <a className="jc-link" href={source.url} rel="noopener noreferrer">
                          {source.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : null}
        </Box>
      </Box>
    </div>
  );
}
