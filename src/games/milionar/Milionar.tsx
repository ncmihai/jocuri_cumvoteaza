import { useState } from "react";
import { Box } from "../../kit/Box";
import type { Locale, Text } from "../../types";
import { DEFAULT_MILIONAR_ASSETS } from "./assets";
import {
  RUNGS,
  advanceRung,
  confirmChoice,
  initialRunState,
  pickChoice,
  safetyNetAmount,
  securedAmount,
  useClue,
  useFiftyFifty,
  useSwap,
  walkAway,
} from "./state";
import type { RunState } from "./state";
import { T, fill, formatLei } from "./text";
import type { MilionarAssets, MilionarData, QuestionCategory } from "./types";

export interface MilionarProps {
  data: MilionarData;
  locale: Locale;
  /** Optional deterministic seed (for tests/reproducibility). Omit in production for fresh runs. */
  seed?: number;
  /** Optional overrides for any of the five illustrated game assets. */
  assets?: Partial<MilionarAssets>;
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

const CATEGORY_LABEL: Record<QuestionCategory, Text> = {
  presidents: T.catPresidents,
  governments: T.catGovernments,
  elections: T.catElections,
  motions: T.catMotions,
  parties: T.catParties,
  budget: T.catBudget,
  extra: T.catExtra,
};

const DEFAULT_INITIAL_SEED = 20261216;

function randomSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
}

/**
 * Milionarul politic (Political Millionaire): a 10-rung trivia game on public Romanian
 * political records, with two safety nets (rungs 3 and 7), walk-away, and three lifelines.
 * Pure client component: receives all data as props and never touches the network.
 */
export function Milionar({ data, locale, seed, assets }: MilionarProps) {
  const t = (text: Text) => text[locale];
  const sourceLabel = (src: { label: string; labelEn?: string }) => (locale === "en" && src.labelEn ? src.labelEn : src.label);
  const media: MilionarAssets = { ...DEFAULT_MILIONAR_ASSETS, ...assets };

  const [state, setState] = useState<RunState>(() => initialRunState(data, seed ?? DEFAULT_INITIAL_SEED));

  function startNewRun() {
    const nextSeed = seed !== undefined ? (state.seed + 1) >>> 0 : randomSeed();
    setState(initialRunState(data, nextSeed));
  }

  if (state.status === "insufficient" || !state.plan) {
    return (
      <div className="jc-root">
        <Box as="section" title={t(T.title)} headingLevel={2}>
          <p role="status">{t(T.insufficientData)}</p>
        </Box>
      </div>
    );
  }

  const rung = RUNGS[state.rungIndex]!;
  const question = state.plan.questions[state.rungIndex]!;
  const secured = securedAmount(state.rungIndex);
  const canSwap = state.lifelines.swap && state.plan.reserves[rung.tier] !== null;
  const lastEntry = state.history[state.history.length - 1];
  const clearedRungs = state.history.filter((entry) => entry.matched).length;

  return (
    <div className="jc-root">
      <section className="jc-milionar" aria-label={t(T.title)}>
        <div className="jc-milionar-stage">
          <img className="jc-milionar-hero" src={media.stageHero} alt={t(T.stageAlt)} />
          <div className="jc-milionar-scrim" aria-hidden="true" />
          <div className="jc-milionar-hud">
            <div className="jc-milionar-pill">
              <span>{fill(t(T.rungPill), { step: rung.step, total: RUNGS.length })}</span>
              <span className="jc-milionar-pill-amount">{formatLei(rung.amount, locale)}</span>
            </div>

            {state.status !== "finished" ? (
              <div className="jc-milionar-lifelines">
                <button
                  type="button"
                  className="jc-milionar-life"
                  disabled={state.status !== "asking" || !state.lifelines.fiftyFifty}
                  onClick={() => setState(useFiftyFifty)}
                >
                  <img className="jc-milionar-life-icon" src={media.lifeline5050} alt="" aria-hidden="true" />
                  <span>{t(T.life5050)}</span>
                </button>
                <button
                  type="button"
                  className="jc-milionar-life"
                  disabled={state.status !== "asking" || !state.lifelines.clue}
                  onClick={() => setState(useClue)}
                >
                  <img className="jc-milionar-life-icon" src={media.lifelineArchive} alt="" aria-hidden="true" />
                  <span>{t(T.lifeClue)}</span>
                </button>
                <button
                  type="button"
                  className="jc-milionar-life"
                  disabled={state.status !== "asking" || !canSwap}
                  onClick={() => setState(useSwap)}
                >
                  <img className="jc-milionar-life-icon" src={media.lifelineSwap} alt="" aria-hidden="true" />
                  <span>{t(T.lifeSwap)}</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        {state.status === "finished" ? (
          <div className="jc-milionar-summary">
            <div className="jc-milionar-summary-hero">
              <img className="jc-milionar-seal" src={media.sealFinish} alt={t(T.sealAlt)} />
              <div>
                <h2 className="jc-milionar-summary-title">
                  {fill(
                    t(
                      state.outcome === "completed"
                        ? T.summaryTitleCompleted
                        : state.outcome === "walked-away"
                          ? T.summaryTitleWalked
                          : T.summaryTitleStopped,
                    ),
                    { amount: formatLei(state.finalAmount, locale) },
                  )}
                </h2>
                <p className="jc-muted">{fill(t(T.summaryRungs), { cleared: clearedRungs, total: RUNGS.length })}</p>
                <button type="button" className="jc-milionar-cta" onClick={startNewRun}>
                  {t(T.newRun)}
                </button>
              </div>
            </div>

            <h3 className="jc-heading jc-subheading">{t(T.summaryRecapTitle)}</h3>
            <ol className="jc-milionar-recap">
              {state.history.map((entry, idx) => {
                const exactText = entry.question.choices[entry.question.answerIndex][locale];
                const pickedText = entry.picked !== null ? entry.question.choices[entry.picked]?.[locale] : null;
                return (
                  <li key={`${entry.question.id}-${idx}`} className="jc-milionar-recap-item">
                    <p className="jc-milionar-recap-q">
                      {idx + 1}. {entry.question.prompt[locale]}
                    </p>
                    <p className="jc-milionar-recap-meta">
                      {entry.matched ? "✓ " : entry.walkedAway ? "— " : "× "}
                      <strong>{t(T.recapAnswerLabel)}</strong> {exactText}
                      {pickedText && !entry.matched ? ` · ${t(T.recapPickedLabel)} ${pickedText}` : ""}
                      {entry.walkedAway ? ` · ${t(T.recapWalkedNote)}` : ""}
                    </p>
                    <p className="jc-milionar-recap-meta">
                      {entry.question.explanation[locale]}{" "}
                      <a className="jc-link" href={entry.question.source.url} rel="noopener noreferrer">
                        {sourceLabel(entry.question.source)}
                      </a>
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          <div className="jc-milionar-body">
            <div className="jc-milionar-qpanel">
              <div className="jc-milionar-qheader">
                <span className="jc-milionar-cat">{t(CATEGORY_LABEL[question.category])}</span>
                <button
                  type="button"
                  className="jc-milionar-stop"
                  disabled={state.status !== "asking" || secured === 0}
                  onClick={() => setState(walkAway)}
                >
                  {secured > 0 ? fill(t(T.walkAway), { amount: formatLei(secured, locale) }) : t(T.walkAwayLocked)}
                </button>
              </div>

              <p className="jc-milionar-qtext">{question.prompt[locale]}</p>

              {state.clueOpen ? (
                <div className="jc-milionar-clue" role="note">
                  <span className="jc-milionar-clue-title">{t(T.clueHeading)}</span>
                  {question.clue[locale]}
                </div>
              ) : null}

              <div className="jc-milionar-answers">
                {question.choices.map((choice, idx) => {
                  const isCut = state.eliminated.includes(idx);
                  const isPicked = state.picked === idx;
                  const isRevealed = state.status === "revealed";
                  const isExact = isRevealed && idx === question.answerIndex;
                  const isMissed = isRevealed && isPicked && idx !== question.answerIndex;
                  const className = [
                    "jc-milionar-ans",
                    isCut ? "jc-milionar-ans--cut" : "",
                    isExact ? "jc-milionar-ans--exact" : "",
                    isMissed ? "jc-milionar-ans--missed" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <button
                      key={OPTION_KEYS[idx]}
                      type="button"
                      className={className}
                      aria-pressed={isPicked}
                      disabled={isCut || isRevealed}
                      onClick={() => setState((s) => pickChoice(s, idx))}
                    >
                      <span className="jc-milionar-key">{OPTION_KEYS[idx]}</span>
                      <span className="jc-milionar-ans-label">{choice[locale]}</span>
                      {isExact ? (
                        <span className="jc-milionar-mark" aria-hidden="true">
                          ✓
                        </span>
                      ) : isMissed ? (
                        <span className="jc-milionar-mark" aria-hidden="true">
                          ×
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="jc-milionar-actions">
                {state.status === "asking" ? (
                  <>
                    <button
                      type="button"
                      className="jc-milionar-cta"
                      disabled={state.picked === null}
                      onClick={() => setState(confirmChoice)}
                    >
                      {t(T.finalAnswer)}
                    </button>
                    <p className="jc-milionar-hint">{state.picked === null ? t(T.pickHint) : t(T.confirmHint)}</p>
                  </>
                ) : (
                  <button type="button" className="jc-milionar-cta" onClick={() => setState(advanceRung)}>
                    {state.outcome === null ? `${t(T.nextQuestion)} →` : t(T.viewSummary)}
                  </button>
                )}
              </div>

              {state.status === "revealed" && lastEntry ? (
                <div className="jc-milionar-reveal" role="status">
                  <p className={`jc-milionar-reveal-head${lastEntry.matched ? "" : " jc-milionar-reveal-head--alt"}`}>
                    {lastEntry.walkedAway
                      ? fill(t(T.revealWalkAway), { amount: formatLei(lastEntry.amountAfter, locale) })
                      : lastEntry.matched
                        ? fill(t(state.outcome === "completed" ? T.revealTop : T.revealExact), {
                            amount: formatLei(lastEntry.amountAfter, locale),
                          })
                        : fill(t(T.revealMismatch), {
                            answer: question.choices[question.answerIndex][locale],
                          })}
                  </p>
                  {!lastEntry.matched && !lastEntry.walkedAway ? (
                    <p className="jc-milionar-reveal-copy">
                      {safetyNetAmount(state.rungIndex) > 0
                        ? fill(t(T.revealSafetyNet), { amount: formatLei(safetyNetAmount(state.rungIndex), locale) })
                        : t(T.revealBeforeSafety)}
                    </p>
                  ) : null}
                  <p className="jc-milionar-reveal-copy">{question.explanation[locale]}</p>
                  <p className="jc-milionar-reveal-copy">
                    <strong>{t(T.sourcePrefix)}</strong>{" "}
                    <a className="jc-link" href={question.source.url} rel="noopener noreferrer">
                      {sourceLabel(question.source)}
                    </a>
                  </p>
                </div>
              ) : null}
            </div>

            <aside className="jc-milionar-ladder" aria-label={t(T.ladderTitle)}>
              <div className="jc-milionar-ladder-head">
                <span>{t(T.ladderTitle)}</span>
                <span>{t(T.ladderCurrency)}</span>
              </div>
              <ol className="jc-milionar-rungs" reversed>
                {[...RUNGS].reverse().map((r) => {
                  const idx = r.step - 1;
                  const isActive = idx === state.rungIndex;
                  const isDone = idx < state.rungIndex;
                  const cls = [
                    "jc-milionar-rung",
                    r.safe ? "jc-milionar-rung--safe" : "",
                    isActive ? "jc-milionar-rung--active" : "",
                    isDone ? "jc-milionar-rung--done" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <li key={r.step} className={cls} aria-current={isActive ? "step" : undefined}>
                      <span>{r.step}</span>
                      <span>
                        {formatLei(r.amount, locale).replace(/ lei$/, "")}
                        {r.safe ? " ★" : ""}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </aside>
          </div>
        )}

        {data.sources.length > 0 ? (
          <div className="jc-milionar-footer">
            <span>{t(T.sourcesTitle)}: </span>
            {data.sources.map((src, i) => (
              <span key={src.url}>
                {i > 0 ? " · " : ""}
                <a className="jc-milionar-footer-link" href={src.url} rel="noopener noreferrer">
                  {sourceLabel(src)}
                </a>
              </span>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
