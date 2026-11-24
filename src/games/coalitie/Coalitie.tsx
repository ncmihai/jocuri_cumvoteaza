import { useId } from "react";
import type { KeyboardEvent } from "react";
import type { Locale } from "../../types";
import { CoalitieIstoric } from "./CoalitieIstoric";
import { CoalitieSimulare } from "./CoalitieSimulare";
import { T } from "./text";
import type { CoalitionHistoryData, CoalitionSimData } from "./types";

export type CoalitieMode = "istoric" | "simulare";

export interface CoalitieProps {
  /** Which mode is open. The page owns it (a link, a query parameter); the tabs only ask for a change. */
  mode: CoalitieMode;
  history: CoalitionHistoryData;
  sim: CoalitionSimData;
  locale: Locale;
  /**
   * Today as an ISO date (yyyy-mm-dd), given by the page so server and browser agree.
   * It caps every legislature in mode Istoric: no day after it can be picked, whatever the legislature's planned end.
   */
  today: string;
  /** The player chose another legislature or day in mode Istoric. */
  onPick: (legislatureId: string, date: string) => void;
  /** The player chose another election in mode Simulare. */
  onPickElection: (electionId: string) => void;
  onMode: (mode: CoalitieMode) => void;
}

const MODES: Array<{ mode: CoalitieMode; label: typeof T.tabIstoric }> = [
  { mode: "istoric", label: T.tabIstoric },
  { mode: "simulare", label: T.tabSimulare },
];

/**
 * Coaliția: a two-tab switch between mode Istoric and mode Simulare. Both
 * modes stay mounted, the other one hidden, so what the player did in one
 * is still there when they come back.
 */
export function Coalitie({ mode, history, sim, locale, today, onPick, onPickElection, onMode }: CoalitieProps) {
  const uid = useId();
  const tabId = (m: CoalitieMode) => `${uid}-tab-${m}`;
  const panelId = (m: CoalitieMode) => `${uid}-panel-${m}`;

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = MODES.length - 1;
    const target =
      event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : undefined;
    const next = target === undefined ? undefined : MODES[target];
    if (!next) return;
    event.preventDefault();
    onMode(next.mode);
    document.getElementById(tabId(next.mode))?.focus();
  }

  return (
    <div className="jc-root">
      <div role="tablist" aria-label={T.tabsLabel[locale]} className="jc-row jc-tabs">
        {MODES.map(({ mode: m, label }, index) => (
          <button
            key={m}
            id={tabId(m)}
            type="button"
            role="tab"
            className="jc-button jc-tab"
            aria-selected={mode === m}
            aria-controls={panelId(m)}
            tabIndex={mode === m ? 0 : -1}
            onClick={() => onMode(m)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {label[locale]}
          </button>
        ))}
      </div>
      <div id={panelId("istoric")} role="tabpanel" aria-labelledby={tabId("istoric")} hidden={mode !== "istoric"}>
        <CoalitieIstoric data={history} locale={locale} today={today} onPick={onPick} />
      </div>
      <div id={panelId("simulare")} role="tabpanel" aria-labelledby={tabId("simulare")} hidden={mode !== "simulare"}>
        <CoalitieSimulare data={sim} locale={locale} onPickElection={onPickElection} />
      </div>
    </div>
  );
}
