import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Box } from "../../kit/Box";
import { Hemicycle } from "../../kit/Hemicycle";
import { partyColor } from "../../kit/color";
import { downloadJpg, fontFamilyOf, imageModel, renderCanvas } from "../../kit/export-image";
import type { Locale, Text } from "../../types";
import { sortParties, thresholdFor } from "./logic";
import type { Role } from "./logic";
import {
  MAX_ALLIANCE,
  MINORITIES_ID,
  OTHER_ID,
  addNewParty,
  initialState,
  maxShare,
  maxTypedSeats,
  resetToReal,
  setAlliance,
  setRole,
  setShare,
  setTypedSeats,
  simulate,
} from "./simulare-state";
import type { SimState } from "./simulare-state";
import { fill, T } from "./text";
import type { CoalitionSimData } from "./types";

export interface CoalitieSimulareProps {
  data: CoalitionSimData;
  locale: Locale;
  /** The player chose another election as the base. The site navigates; the playground swaps fixtures. */
  onPickElection: (electionId: string) => void;
}

const ROLES: Array<{ role: Role; label: Text }> = [
  { role: "coalition", label: T.roleCoalition },
  { role: "support", label: T.roleSupport },
  { role: "opposition", label: T.roleOpposition },
];
const NEW_PARTY_NAMES: Text[] = [T.partyNewA, T.partyNewB, T.partyNewC];
/** A slider step is a hundredth of a percentage point: real shares have two decimals, and a coarser step would move the thumb on first touch. */
const SHARE_STEP = 0.01;

/** dd.mm.yyyy in Romanian; the ISO form, which cannot be misread, in English. */
function formatDate(iso: string, locale: Locale): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return parts && locale === "ro" ? `${parts[3]}.${parts[2]}.${parts[1]}` : iso;
}

/**
 * Mode Simulare: start from a real election's shares and seats, move the
 * shares (the seats are recalculated, and the screen says that is an
 * approximation), give each list a role, and see whether the coalition wins
 * the investiture. The game computes; it never grades.
 */
export function CoalitieSimulare(props: CoalitieSimulareProps) {
  // Another election means other lists: start from its real result.
  return <SimulareGame key={props.data.election.id} {...props} />;
}

function SimulareGame({ data, locale, onPickElection }: CoalitieSimulareProps) {
  const t = (text: Text) => text[locale];
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SimState>(() => initialState(data));
  // While a slider is dragged the rows keep their order: moving the row under the pointer ends the drag.
  const [frozen, setFrozen] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  // Takes the drag's release listeners off the window: at the end of a drag, on a new drag, on unmount.
  const dropRelease = useRef<(() => void) | null>(null);
  useEffect(() => () => dropRelease.current?.(), []);
  const sim = useMemo(() => simulate(state, data), [state, data]);
  const number = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 2 });

  const names: Record<string, string> = { [MINORITIES_ID]: t(T.simMinorities) };
  const colors: Record<string, string | null> = {};
  for (const list of data.lists) {
    // The rest-of-the-lists entry is named by its id in the page's language, never by the loader's Romanian name.
    names[list.id] = list.id === OTHER_ID ? t(T.simOtherLists) : list.shortName;
    colors[list.id] = list.color;
  }
  state.added.forEach((id, i) => {
    names[id] = t(NEW_PARTY_NAMES[i]!);
  });

  const deputiesOf = (id: string) => sim.seats[id]?.deputies ?? 0;
  const parties = Object.keys(state.lists)
    .filter((id) => id !== OTHER_ID)
    .map((id) => ({ id, shortName: names[id] ?? id }));
  const ranked = sortParties(parties, (p) => deputiesOf(p.id));
  const shownOrder = frozen?.filter((id) => state.lists[id] && id !== OTHER_ID) ?? ranked.map((p) => p.id);
  const roleOf = (id: string): Role => (id === MINORITIES_ID ? state.minorityRole : state.lists[id]?.role ?? "opposition");
  const jointOf = (id: string) => (sim.seats[id]?.deputies ?? 0) + (sim.seats[id]?.senate ?? 0);
  const inRole = (role: Role) =>
    sortParties([...parties, { id: MINORITIES_ID, shortName: names[MINORITIES_ID]! }], (p) => deputiesOf(p.id))
      .filter((p) => roleOf(p.id) === role)
      .map((p) => ({ color: partyColor(colors[p.id]), label: p.shortName, count: jointOf(p.id) }));

  const elections = data.elections.some((e) => e.id === data.election.id) ? data.elections : [data.election, ...data.elections];
  const { outcome } = sim;
  const headline = fill(t(T.headline), { n: outcome.coalition, needed: outcome.needed });
  const statusLine = !sim.hasCoalition
    ? t(sim.hasSupport ? T.onlySupporters : T.nothingPicked)
    : outcome.outcome === "majority"
      ? t(T.statusMajority)
      : outcome.outcome === "minority-supported"
        ? fill(t(T.simMinoritySupported), { n: outcome.coalition, w: outcome.withSupport, needed: outcome.needed })
        : t(T.statusNoMajority);

  /**
   * The picture of the screen: the hemicycle with the coalition and its support, the
   * outcome lines and a fixed footer. Names and numbers come from the data and the
   * state, words from text.ts; nothing the player typed is drawn.
   */
  async function saveImage() {
    setSaving(true);
    try {
      // A web font the page uses is ready before the canvas asks for it.
      await document.fonts?.ready;
      const section = (role: Role, label: Text) => inRole(role).map((group) => ({ ...group, section: t(label) }));
      const model = imageModel({
        title: t(T.simulareTitle),
        lines: [headline, statusLine],
        seats: [...section("coalition", T.roleCoalition), ...section("support", T.roleSupport)],
        total: sim.total,
        footer: t(T.imageFooter),
        fontFamily: fontFamilyOf(rootRef.current),
      });
      const canvas = renderCanvas(model);
      if (canvas) await downloadJpg(canvas, `coalitie-simulare-${data.election.id.replace(/[^\w-]+/g, "-")}.jpg`);
    } finally {
      setSaving(false);
    }
  }

  function freezeOrder() {
    dropRelease.current?.();
    setFrozen(ranked.map((p) => p.id));
    const release = () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      dropRelease.current = null;
      setFrozen(null);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    dropRelease.current = release;
  }

  function row(id: string) {
    const list = state.lists[id];
    if (!list) return null;
    const name = names[id] ?? id;
    const shareId = `${uid}-share-${id}`;
    return (
      <li key={id} className="jc-sim-row">
        <p className="jc-sim-name">
          <span className="jc-chip-swatch" style={{ background: partyColor(colors[id]) }} aria-hidden="true" />
          {name}
        </p>
        <div className="jc-fieldgroup">
          <label className="jc-label" htmlFor={shareId}>
            {fill(t(T.simShare), { name })}
          </label>
          <div className="jc-row">
            <input
              id={shareId}
              className="jc-range"
              type="range"
              min={0}
              max={maxShare(state, id)}
              step={SHARE_STEP}
              value={list.share}
              onPointerDown={freezeOrder}
              onChange={(event) => setState((s) => setShare(s, id, Number(event.target.value)))}
            />
            <output htmlFor={shareId}>{number(list.share)}%</output>
          </div>
        </div>
        {id === OTHER_ID ? null : (
          <>
            <div className="jc-row jc-sim-fields">
              <NumberField
                id={`${uid}-alliance-${id}`}
                label={fill(t(T.simAlliance), { name })}
                value={list.allianceMembers}
                min={1}
                max={MAX_ALLIANCE}
                onChange={(n) => setState((s) => setAlliance(s, id, n))}
              />
              {(["deputies", "senate"] as const).map((chamber) => (
                <NumberField
                  key={chamber}
                  id={`${uid}-${chamber}-${id}`}
                  label={fill(t(chamber === "deputies" ? T.simSeatsDeputies : T.simSeatsSenate), { name })}
                  value={sim.seats[id]?.[chamber] ?? 0}
                  min={0}
                  max={maxTypedSeats(state, data, id, chamber)}
                  onChange={(n) => setState((s) => setTypedSeats(s, data, id, chamber, n))}
                />
              ))}
            </div>
            <p className="jc-muted">{fill(t(T.simThreshold), { n: thresholdFor(list.allianceMembers) })}</p>
            <RoleGroup
              name={`${uid}-role-${id}`}
              legend={fill(t(T.simRole), { name })}
              value={list.role}
              locale={locale}
              onChange={(role) => setState((s) => setRole(s, id, role))}
            />
          </>
        )}
      </li>
    );
  }

  return (
    <div className="jc-root" ref={rootRef}>
      <Box as="section" title={t(T.simulareTitle)} headingLevel={2}>
        <p>{t(T.simulareIntro)}</p>
        <div className="jc-fieldgroup">
          <label className="jc-label" htmlFor={`${uid}-election`}>
            {t(T.electionLabel)}
          </label>
          <select
            id={`${uid}-election`}
            className="jc-field"
            value={data.election.id}
            onChange={(event) => onPickElection(event.target.value)}
          >
            {elections.map((e) => (
              <option key={e.id} value={e.id}>
                {formatDate(e.heldOn, locale)} · {e.legislatureLabel}
              </option>
            ))}
          </select>
        </div>

        <Box as="div" title={t(T.simListsTitle)} headingLevel={3}>
          {state.approximated ? (
            <p className="jc-note">
              <span className="jc-badge">{t(T.simApprox)}</span> {t(T.simApproxNote)}
            </p>
          ) : null}
          <p className="jc-muted">{t(T.simRolesHelp)}</p>
          <ul className="jc-list">
            {shownOrder.map(row)}
            {state.lists[OTHER_ID] ? row(OTHER_ID) : null}
            <li className="jc-sim-row">
              <p className="jc-sim-name">{names[MINORITIES_ID]}</p>
              <p className="jc-muted">{fill(t(T.simMinoritiesSeats), { n: data.minoritySeats })}</p>
              <RoleGroup
                name={`${uid}-role-${MINORITIES_ID}`}
                legend={fill(t(T.simRole), { name: names[MINORITIES_ID] ?? "" })}
                value={state.minorityRole}
                locale={locale}
                onChange={(role) => setState((s) => setRole(s, MINORITIES_ID, role))}
              />
            </li>
          </ul>
          <p className="jc-muted">
            {fill(t(T.simSeatsGiven), {
              d: sim.given.deputies,
              dp: sim.pools.deputies,
              s: sim.given.senate,
              sp: sim.pools.senate,
            })}
          </p>
          <div className="jc-row">
            <button
              type="button"
              className="jc-button"
              disabled={state.added.length >= NEW_PARTY_NAMES.length}
              onClick={() => setState(addNewParty)}
            >
              {t(T.simAddParty)}
            </button>
            <button type="button" className="jc-button" onClick={() => setState((s) => resetToReal(s, data))}>
              {t(T.simBack)}
            </button>
          </div>
        </Box>

        <Box as="div" title={t(T.coalitionTitle)} headingLevel={3}>
          <Hemicycle title={t(T.simHemicycleTitle)} total={sim.total} seats={[...inRole("coalition"), ...inRole("support")]} />
          <div role="status" className="jc-result">
            <p className="jc-headline">{headline}</p>
            <p className="jc-muted">
              {fill(t(T.breakdown), { d: sim.coalition.deputies, s: sim.coalition.senate, n: outcome.coalition })}
            </p>
            <p className="jc-status">{statusLine}</p>
          </div>
          <div className="jc-row">
            <button type="button" className="jc-button" disabled={saving} onClick={saveImage}>
              {t(T.saveImage)}
            </button>
          </div>
        </Box>

        {data.sources.length > 0 ? (
          <>
            <h3 className="jc-heading jc-subheading">{t(T.sourcesTitle)}</h3>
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
      </Box>
    </div>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** A small whole-number input with its label. An emptied field reads as 0. */
function NumberField({ id, label, value, min, max, onChange }: NumberFieldProps) {
  return (
    <div className="jc-fieldgroup">
      <label className="jc-label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className="jc-field jc-num"
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

interface RoleGroupProps {
  name: string;
  legend: string;
  value: Role;
  locale: Locale;
  onChange: (role: Role) => void;
}

/** Coalition, support or opposition for one list: a radio group, so the arrow keys move between the three. */
function RoleGroup({ name, legend, value, locale, onChange }: RoleGroupProps) {
  return (
    <fieldset className="jc-roles" role="radiogroup">
      <legend className="jc-label">{legend}</legend>
      {ROLES.map(({ role, label }) => (
        <label key={role} className="jc-radio">
          <input className="jc-radio-input" type="radio" name={name} value={role} checked={value === role} onChange={() => onChange(role)} />
          {label[locale]}
        </label>
      ))}
    </fieldset>
  );
}
