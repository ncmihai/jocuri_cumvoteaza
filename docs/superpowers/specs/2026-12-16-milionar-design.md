# Milionarul politic (`milionar`) — Design Specification

- **Date:** 2026-12-16
- **Target repos:** `jocuri_cumvoteaza` (package `jocuri-cumvoteaza`, bumped locally to `0.2.0` with no git push) + read-only sample export helper in `cumsevoteaza` (`tools/games/export-samples.ts` & `apps/web/lib/games/milionar-data.ts`/`milionar-map.ts`) to produce the real sample JSON from the dev database. Wiring the live `/[locale]/jocuri/milionar` site route & upgrading `cumsevoteaza`'s GitHub dependency to `#v0.2.0` is deferred to a follow-up once the owner playtests in `npm run playground` and cuts `v0.2.0`.
- **Status:** Ready for owner approval
- **Size:** Project (new full game + Nano Banana asset pipeline + real dev-DB sample export)

---

## 1. Intent and Why

Visitors come to `cumvoteaza.ncmihai.dev` for laws, votes, or politicians, or land on `/jocuri` looking for an approachable way to engage with post-1990 Romanian political history. **Milionarul politic** (*Political Millionaire*) turns the site's verified public records into a fast, tense, *Who Wants to Be a Millionaire*-style 10-rung trivia game.

The goal is mainstream civic recognition — questions ordinary people can actually know or reason through (presidents, prime ministers, presidential runoffs, top parties in parliamentary elections, censure motions that toppled governments, major party renames, biggest ministries in the state budget) — never obscure micro-facts. Every question ends by citing the real source and linking straight back to the corresponding page on `cumvoteaza`.

---

## 2. Goals, Non-Goals, and Anti-Goals

### Goals
- A complete, atmospheric 10-rung *Millionaire*-style trivia game in `jocuri_cumvoteaza` (`src/games/milionar/`), playable in 2–3 minutes, bilingual RO + EN.
- 100% grounded in real data already held by `cumsevoteaza` (zero database migrations, zero invented facts, zero manual party-leader tables).
- Distinct high-craft visual direction combining the monumental neoclassical hemicycle stage (**A**), tactile 3D hard-offset bordered frames & pressable controls (**B**), and warm emerald–burgundy–mahogany–antique-brass prestige studio atmosphere (**C**), powered by custom **Nano Banana** illustrated assets (optimized `.webp`).
- Full compliance with `jocuri_cumvoteaza`'s modularity (`src/games/milionar/` + `src/registry.ts` + `data/` sample + `playground/main.tsx` mount) and `cumsevoteaza`'s read-only loader + sample-export pattern.

### Non-Goals (explicitly deferred from v1)
- **Daily Challenge ("Provocarea zilei") & shareable 1200×630 JPG card** — explicitly deferred by owner for a later iteration.
- **Party leaders ("cine era șeful PSD în anul X")** — `cumsevoteaza` explicitly does not store party chairs/presidents; excluded to preserve the "strictly from site data" rule.
- **Accounts, leaderboards, server-side persistence, audio/sound effects, countdown timers** — none in v1.
- **Changes to `Coaliția` (`CoalitieSimulare`)** — explicitly set aside by owner.

### Anti-Goals (failure even if technically working)
- **Any party or person looks favoured, mocked, or graded.** All parties/people are treated identically; distractor selection uses neutral structural rules (same category/era), never editorial framing.
- **Policy/opinion questions or "which party voted X" questions.** Only verifiable institutional/historical facts (who held office, election outcomes, censure motion outcomes, party renames, budget magnitudes).
- **Ambiguous questions with more than one defensible answer** (e.g. asking "who was Prime Minister in 2012?" when three PMs served in 2012, or using the annulled Nov 2024 presidential round without excluding/explaining it).
- **Violating `grading.test.ts` or `copy.test.ts`.** Every visible string in `src/games/milionar/text.ts` and `src/registry.ts` must pass the existing `GRADING` regex (no `corect`, `greșit`, `scor`, `puncte`, `câștig`, `pierzi`, `win`, `fail`, `wrong`, `correct`, `good`, `bad`, `bravo`, `stars`) and use comma-below Romanian diacritics (`ș ț Ș Ț`, never cedillas).
- **Leaking global CSS or breaking `cumsevoteaza`'s CSP.** All styles stay scoped under `.jc-root` with `jc-` classes and `--jc-` variables; zero external network requests or external CDN images.

---

## 3. Approaches Considered

| Approach | Summary | Trade-offs |
|---|---|---|
| **1. Structured DB facts → engine in `jocuri_cumvoteaza`** | Site passes compact typed facts from DB (presidents, governments, elections, motions, party events, budget totals); `jocuri_cumvoteaza/src/games/milionar/logic.ts` builds RO/EN questions, smart distractors, clues, and difficulty tiers. | All game logic & bilingual templates live open-source and unit-tested in `jocuri_cumvoteaza` (matching `Coaliția`), but templates must guard carefully against grammar/ambiguity edge cases. |
| **2. Pre-built `TriviaQuestion[]` in `cumsevoteaza`** | Site generates finished RO/EN question objects; `jocuri_cumvoteaza` is only a generic quiz player. | Simplest package contract, but pushes the core question/distractor engine into the private site repo and forces sample regeneration on any copy tweak. |
| **3. Hybrid (Approach 1 + optional `extraQuestions`)** *(Chosen)* | Approach 1 as the primary open-source fact-to-question engine in `jocuri_cumvoteaza`, plus an optional `extraQuestions?: MilionarQuestion[]` slot on `MilionarData` for future curated/special questions. | Keeps 100% of Approach 1's architecture and testability while leaving a clean, non-breaking extension point for future curated civic questions. |

**Owner decision:** **Approach 3**.

---

## 4. What the Owner Decided

1. **Data source (Option A):** Strictly existing `cumsevoteaza` database records; no manual party-leader dataset.
2. **Game format (Version 1):** Classic *Millionaire* condensed to **10 rungs**, virtual lei ladder (`500` → `1.000.000 lei`), **2 safety nets** (rungs 3 and 7), **"Mă opresc aici"** (walk away), and **3 lifelines** (`50:50`, `Indiciu din arhive`, `Schimbă întrebarea`).
3. **Play mode (v1):** Free play only ("Partidă nouă" draws a fresh 10-question run). Daily challenge & JPG share card deferred.
4. **Visual direction (Fused A + B + C with Nano Banana assets):**
   - **Stage backdrop (A+C fusion):** Monumental nocturnal neoclassical parliament hemicycle (composition of A) rendered in deep forest emerald, dark mahogany, burgundy velvet, and warm antique-brass spotlights (vibe of C) — validated via the interactive browser mockup (`fused-hero.jpg`).
   - **UI panels & buttons (B's 3D tactile frames in C's palette):** Thick dark outlines (`3px solid #070e0c`), hard offset 3D shadows (`4px–6px 0`), crisp press-down shift (`translate(3px, 3px)`), warm parchment/cream cards (`#f7efe2` / `#fff9ee`) paired with deep emerald surface (`#142824`), burgundy accents (`#881e2b`), and antique brass highlights (`#d9a75a` / `#f6dc9f`).
5. **Architecture:** **Approach 3** (structured facts engine in `jocuri_cumvoteaza` + optional `extraQuestions`).

---

## 5. Game Mechanics & State Machine

### 5.1 Registry Entry (`src/registry.ts`)
- `slug`: `"milionar"`
- `title`: `{ ro: "Milionarul politic", en: "Political Millionaire" }` *(designer call — confirmable by owner)*
- `blurb`: `{ ro: "Zece întrebări din arhivele politicii românești, trei ajutoare și două praguri de siguranță.", en: "Ten questions from the Romanian politics archives, three lifelines and two safety nets." }`
- `minutes`: `3`
- `style`: `"board"` (keeps `GameStyle = "board" | "noir"` backwards-compatible; the game's emerald-burgundy-brass stage applies via `.jc-milionar` inside `.jc-root`!)
- `since`: `"0.2.0"`

### 5.2 The 10-Rung Ladder
| Rung | Virtual Amount (RO / EN) | Difficulty Tier | Safety Net |
|---:|---|---|---|
| 1 | `500 lei` | Easy (Tier 1) | — |
| 2 | `2.000 lei` | Easy (Tier 1) | — |
| 3 | `5.000 lei` | Easy (Tier 1) | **Safety Net 1 (`★`)** |
| 4 | `10.000 lei` | Medium (Tier 2) | — |
| 5 | `25.000 lei` | Medium (Tier 2) | — |
| 6 | `50.000 lei` | Medium (Tier 2) | — |
| 7 | `100.000 lei` | Medium (Tier 2) | **Safety Net 2 (`★`)** |
| 8 | `250.000 lei` | Hard (Tier 3) | — |
| 9 | `500.000 lei` | Hard (Tier 3) | — |
| 10 | `1.000.000 lei` | Hard (Tier 3) | Top rung (`★`) |

*(Note: EN formatting uses `2,000 lei`, `1,000,000 lei`; RO uses `2.000 lei`, `1.000.000 lei` via `toLocaleString(locale)`.)*

### 5.3 Turn Flow & States
1. **Intro / Start overlay** (optional compact start card over the stage, or starts directly on Rung 1 — **designer call:** start directly on Rung 1 with a compact 1-line rules note so the player is playing within 1 second, matching `Coaliția`'s zero-friction entry).
2. **Active Question (`phase: "asking"`):**
   - Shows category badge, current rung & amount, question text, 4 answer buttons (`A`, `B`, `C`, `D` — keyboard shortcuts `1–4` or `A–D` optional, standard Tab/Enter/Space required), the 3 lifeline buttons, and **"Mă opresc aici"** (enabled once Rung 1 has been cleared, showing the exact secured amount of the previous rung).
   - Clicking an answer marks it `picked` (`aria-pressed="true"`) and activates the **"Răspuns final"** confirm button. Player can change their pick before confirming.
3. **Lifelines (each usable once per run, only during `phase: "asking"`):**
   - **`50:50`:** Eliminates 2 wrong choices deterministically (seeded per run/question). If the player had highlighted an eliminated choice, clears `picked`.
   - **`Indiciu din arhive`:** Opens the warm-parchment archive note card directly under the question with a real secondary fact from the same record/period (never naming the exact answer).
   - **`Schimbă întrebarea`:** Replaces the current question with an unused reserve question of the **same difficulty tier** (resetting `picked` and any active `50:50`/clue display for that rung). Disabled if no reserve remains in that tier.
4. **Reveal (`phase: "revealed"`):**
   - Triggered on **"Răspuns final"** or **"Mă opresc aici"**.
   - Highlights the real answer (emerald with checkmark `✓` — colour is never the only signal) and, if different, the player's picked choice (burgundy with `×`).
   - Shows a crisp factual explanation + source link(s) to the corresponding `cumvoteaza` page (`rel="noopener noreferrer"`).
   - **If exact match:**
     - Rungs 1–9 → button **"Următoarea întrebare →"** advances to next rung.
     - Rung 10 → transitions to **End Summary (`outcome: "completed"`)** at `1.000.000 lei`.
   - **If mismatch:**
     - Transitions to **End Summary (`outcome: "stopped-mismatch"`)** keeping the last passed **safety net** (`0 lei` if before Rung 3, `5.000 lei` if Rungs 4–7, `100.000 lei` if Rungs 8–10).
   - **If walked away:**
     - Reveals the real answer for the current question + explanation, then transitions to **End Summary (`outcome: "walked-away"`)** keeping the amount of the **last cleared rung**.
5. **End Summary (`phase: "finished"`):**
   - Displays the Nano Banana end-of-run seal illustration, final amount reached (e.g. `100.000 lei`), rung reached (`X / 10`), a review list of all questions seen in the run with their real answers and direct `cumvoteaza` source links, and **"Partidă nouă"** (draws a new run with a fresh seed).
6. **Empty / insufficient data graceful handling:**
   - If the supplied `MilionarData` yields fewer than 10 valid non-ambiguous questions (e.g. an empty DB), the game renders a plain `"Nu avem destule date pentru o partidă completă."` notice without crashing or inventing questions.

### 5.4 Neutrality & `grading.test.ts` Wording Contract
Every visible string lives in `src/games/milionar/text.ts` as `{ ro, en }` pairs and avoids all `GRADING` banned stems (`bun/bună`, `rău/rea`, `bravo`, `scor`, `puncte`, `stele`, `corect/correct`, `greșit/wrong`, `reușit`, `eșec`, `victori*`, `câștig*`, `pierz*`, `win*`, `fail*`, `success*`, `good`, `bad`, `well done`, `score`, `stars`, `points`):
- Exact match: RO `"Exact — ai trecut la {amount}"` / EN `"Exact — reached {amount}"`
- Mismatch: RO `"În realitate: {answer}"` / EN `"In reality: {answer}"`
- Safety net fallback: RO `"Rămâi cu pragul de siguranță: {amount}"` / EN `"You keep the safety net: {amount}"`
- Before first safety net: RO `"Partida se încheie înainte de primul prag de siguranță."` / EN `"The run ends before the first safety net."`
- Walked away: RO `"Te-ai oprit la {amount}"` / EN `"Stopped at {amount}"`
- Top rung: RO `"Ai atins pragul maxim: {amount}"` / EN `"Top rung reached: {amount}"`
- Final answer CTA: RO `"Răspuns final"` / EN `"Final answer"`
- Next question CTA: RO `"Următoarea întrebare"` / EN `"Next question"`
- New run CTA: RO `"Partidă nouă"` / EN `"New run"`

---

## 6. Data Contract (`src/games/milionar/types.ts`)

`MilionarData` carries compact, read-only facts exported from `cumsevoteaza`'s existing tables (target sample size: `< 60 kB`, well under the `200 kB` sample limit):

```ts
export interface SourceRef {
  label: string;
  url: string;
}

export interface PresidentTermFact {
  id: string;
  /** Formatted name, e.g. "Traian Băsescu" */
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
  /** True for interim/acting cabinets (excluded from standard PM & duration comparisons). */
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
  /** Always round 2, excluding annulled rounds. */
  winner: string;
  winnerShare: number;
  runnerUp: string;
  runnerUpShare: number;
  pageUrl: string;
}

export interface ParliamentaryElectionFact {
  id: string;
  year: number;
  heldOn: string;
  /** Top lists nationally (deputies ballot), sorted by votes desc. */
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
  title: { ro: string; en: string };
  pageUrl: string;
}

export interface BudgetTopYearFact {
  year: number;
  /**
   * Top 6 sectoral ministries by budget credits (all_sources scope), sorted descending.
   * Excludes ordonator code 65 ("Ministerul Finanțelor – Acțiuni generale": debt service, EU contributions,
   * general transfers) so sectoral ministries compete fairly and two Finance rows never appear as rival choices.
   */
  topMinistries: Array<{ name: string; creditsMillionLei: number }>;
  pageUrl: string;
}

export interface MilionarQuestion {
  id: string;
  category: "presidents" | "governments" | "elections" | "motions" | "parties" | "budget" | "extra";
  tier: 1 | 2 | 3;
  /** Deduplication topic key so a single run never asks two questions about the same event/year/office. */
  topicKey: string;
  prompt: { ro: string; en: string };
  choices: Array<{ ro: string; en: string }>; // length === 4
  answerIndex: 0 | 1 | 2 | 3;
  clue: { ro: string; en: string };
  explanation: { ro: string; en: string };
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
  /** Optional curated/special questions merged into the pool (Approach 3). */
  extraQuestions?: MilionarQuestion[];
  sources: SourceRef[];
}
```

### Question Generator Rules & Ambiguity Guardrails (`logic.ts`)
Every generated question must pass strict structural invariants:
1. **Exactly 4 distinct choices** (normalized case/diacritics check); if fewer than 3 valid distractors exist in the category pool, the question is skipped.
2. **Unambiguous date anchoring & acting/provisional filtering:**
   - *"Who was President in year Y?"* → only generated for years where **one single non-interim president** covers at least 11 months of year Y (never election/handover years like 1996, 2004, 2014, 2025 without specifying a concrete month, and never interim months).
   - *"Who was Prime Minister in [Month Year]?"* → excludes `acting === true` rows and non-person institutional placeholders (such as `CFSN provizoriu`, filtered out by the site loader when `primeMinisterPersonId` is null or non-person); only generated for months where **one single non-acting government** served the entire month. **Tier 1 (Easy)** picks prominent recent governments (2015–present), **Tier 2 (Medium)** picks 2004–2014, **Tier 3 (Hard)** picks 1990–2003.
   - **Coalition / government composition (Tier 2):** *"Which party was part of the [Government Name] cabinet ([Year])?"* — picks 1 party from `parties` and 3 major parliamentary parties from that era that were *not* in `parties` (only for governments with `acting === false` and `1 <= parties.length <= 3`).
   - **Interim presidents** (e.g. Văcăroiu 2007, Antonescu 2012, Bolojan 2025) → dedicated **Tier 3 (Hard)** template asking who served as *acting/interim* President in that specific year.
3. **Presidential & Parliamentary Elections:**
   - **Tier 1 (Easy):** *"Who came first in the second round of the [Year] presidential election?"* (distractors: other presidential candidates/winners from other years, excluding the actual winner; annulled rounds are excluded by the site loader).
   - **Tier 2 (Medium):** *"Who was the runner-up in the second round of the [Year] presidential election?"* and *"Which party received the most votes in the [Year] parliamentary elections?"* (only when #1 leads #2 by ≥ 1 percentage point).
4. **Censure Motions (Tier 2 — opportunistic):**
   - *"Which government fell after an adopted censure motion in [Month Year]?"* — uses all adopted censure motions present in `parliamentary_motions` (currently 1 in the 2024–2028 DB, automatically growing as historical motions are imported). Distractors: other real non-acting governments from recent legislatures that did not fall to that motion.
5. **Party Lineage — Renames, Mergers, Absorptions & Splits (Tier 2–3):**
   - Covers `party_renamed`, `party_merged`, `party_absorbed`, `party_split`, and `party_founded` from `political_formation_events` (not only strict 1→1 renames, which yield only 3 rows in the DB):
     - `party_renamed` (`1 → 1`): *"Which party was renamed [toName] in [Year]?"* (e.g. `FSN → PD` 1993, `FDSN → PDSR` 1993, `PUR → PC` 2005).
     - `party_merged` / `party_absorbed` (`N → 1`, e.g. `PDSR + PSDR → PSD` 2001): *"Which party was formed in [Year] through the merger of [fromNames]?"* → `[toName]` (or *"Which party merged into [toName] in [Year]?"*).
     - `party_split` (`1 → N`): *"Which party split off from [fromName] in [Year]?"*
   - Distractors: other real historical/current parties from the dataset (never including any party already named in `fromNames` or `toNames`).
6. **Continuous PM Tenure & Sectoral State Budget (Tier 3):**
   - *"Which of these four Prime Ministers held continuous office the longest?"* — `logic.ts` first merges **consecutive non-acting cabinets under the same `primeMinister`** (eliminating the DB asymmetry where `Boc I-II` is one combined row while `Ponta I`–`IV` are separate rows; excludes `acting === true` and currently sitting cabinets with `endsOn === null` unless clearly bounded). Picks 1 clear longest continuous tenure and 3 others each at least 180 days shorter.
   - *"Among sectoral ministries (excluding Finance – General Actions), which ministry had the largest allocated budget in [Year]?"* — uses `topMinistries` (with ordonator code `65` excluded by the loader), only generated when #1 exceeds #2 by at least 10%, with distractors from ranks #2–#6 of that same year.
7. **Clue generation (`Indiciu din arhive`):**
   - Every template produces a real contextual hint (e.g. for a president: the decade/number of terms or next president; for a government: the coalition parties or legislature; for an election: the vote share range or runner-up; for a censure motion: the month and vote count). Never contains the answer string.
8. **Run builder (`buildRun(data, seed)`):**
   - Seeded deterministic PRNG (Mulberry32) so tests are 100% reproducible; UI passes a fresh random seed on mount / "Partidă nouă" (or an optional `seed` prop for tests/storybook).
   - Selects **3 Tier-1 + 4 Tier-2 + 3 Tier-3 = 10 main questions**, plus up to **1 reserve per tier** (for *Schimbă întrebarea*), enforcing unique `topicKey` across all selected questions + reserves. If a tier has fewer questions than needed (e.g. on a tiny fixture), gracefully borrows from adjacent tiers; if total unique questions < 10, returns `null` (triggers the clean "not enough data" notice).

---

## 7. Visual Assets & Nano Banana Pipeline

### Assets to Generate (all 100% neutral: zero text, zero logos, zero people, zero flags)
All generated with **Nano Banana**, then resized & compressed to crisp `.webp` via `cwebp` / `sips` / `sharp`:
1. **`stage-hero.webp`** (1280×720, ~60–90 kB): Already generated and approved (`fused-hero.jpg` — nocturnal neoclassical hemicycle in emerald, mahogany, burgundy velvet, and warm brass dome spotlights).
2. **`lifeline-5050.webp`** (192×192, ~8–12 kB): Illustrated antique-brass & burgundy circular medallion emblem for the 50:50 lifeline (stylized split balance/shield motif, ligne-claire + warm brass gouache finish, dark ink ring).
3. **`lifeline-archive.webp`** (192×192, ~8–12 kB): Illustrated brass & parchment circular medallion emblem for *Indiciu din arhive* (stylized magnifying glass over an archival wax-sealed dossier).
4. **`lifeline-swap.webp`** (192×192, ~8–12 kB): Illustrated brass & emerald circular medallion emblem for *Schimbă întrebarea* (stylized curved double-arrow compass/shuffle motif).
5. **`seal-finish.webp`** (256×256, ~14–20 kB): Illustrated antique-brass & crimson-ribbon parliamentary wax seal emblem for the end-of-run summary card.

### Asset Generation & Delivery (works in `tsup`, Vite `playground`, AND Next.js `cumsevoteaza` + CSP)
- **Generation (part of Phase 1 implementation, no external handoff needed):** During Phase 1, the implementing agent copies the already-approved `fused-hero.jpg` (from `.superpowers/brainstorm/53427-1797409801/content/fused-hero.jpg`) and generates the remaining 4 assets (`lifeline-5050`, `lifeline-archive`, `lifeline-swap`, `seal-finish`) via the built-in Nano Banana `image-generator` subagent, then converts/resizes all 5 locally into optimized `.webp` files in `jocuri_cumvoteaza/src/games/milionar/assets/`.
- **Build & bundling:** A small Node script (`scripts/encode-milionar-assets.mjs`, invoked before `tsup` in `npm run build` or committed as generated `src/games/milionar/assets.ts` from the `.webp` source files) embeds the 5 optimized `.webp` files as `data:image/webp;base64,…` exports (total ~110–140 kB, explicitly allowed by `cumsevoteaza`'s CSP `img-src 'self' data: https:`) **PLUS** `<Milionar />` accepts an optional `assets?: Partial<MilionarAssets>` prop so any host app can override them with static URLs if desired.
- **Why this works everywhere:** `npm run playground` works with zero config, `npm test` (jsdom) works with zero asset-loader mocks, `tsup` produces a single clean ESM bundle, and Next.js 16 standalone build in `cumsevoteaza` requires zero custom webpack/turbopack asset-copying hacks.

---

## 8. Integration Scope (v1 Delivery vs. Follow-up)

### In Scope Now — `jocuri_cumvoteaza` (`0.2.0` local, no push) + real sample export
- **`jocuri_cumvoteaza`:**
  - Bump `package.json` version locally to `0.2.0` (so `src/registry.test.ts` passes `isNotLater(game.since, pkg.version)` with `since: "0.2.0"`); record the new game under `## [Unreleased]` → `### Added` in `CHANGELOG.md` (owner moves it to `[0.2.0]` when cutting the tag).
  - `src/games/milionar/`:
    - `types.ts` — `MilionarData`, `MilionarQuestion`, `MilionarAssets`
    - `text.ts` — all RO/EN copy (checked by `grading.test.ts` and `copy.test.ts`)
    - `logic.ts` & `logic.test.ts` — seeded PRNG, question generators for all 6 DB families + `extraQuestions`, ambiguity guards, distractor builder, 10-rung + reserve run builder, pure state reducer (`pick`, `confirm`, `next`, `walkAway`, `use5050`, `useClue`, `useSwap`, `newRun`)
    - `assets/` + `assets.ts` — the 5 optimized Nano Banana `.webp` assets (`stage-hero`, `lifeline-5050`, `lifeline-archive`, `lifeline-swap`, `seal-finish`)
    - `Milionar.tsx` & `Milionar.test.tsx` — full accessible React component (`.jc-milionar` fused A+B+C styling in `src/kit/kit.css`)
    - `README.md` — what it teaches, data contract, neutrality & ambiguity rules
  - `src/registry.ts` & `src/index.ts` — register `"milionar"` and export `<Milionar />` + types
  - `src/kit/kit.css` — scoped `.jc-root .jc-milionar*` styles (3D tactile frames, emerald/burgundy/brass tokens, responsive desktop 2-column + mobile stacked with compact collapsible/inline rung bar, `prefers-reduced-motion` support, zero sideways scroll 320–1920 px)
  - `data/milionar-sample.json` & `data/SOURCES.md` — real exported sample from `cumsevoteaza` dev DB (< 60 kB)
  - `playground/main.tsx` — mount `milionar` in `MOUNTS`
  - `src/data-samples.test.tsx` — verify the real sample renders and produces ≥ 10 playable rungs
- **`cumsevoteaza` (read-only sample export only, no site page or package upgrade yet):**
  - `apps/web/lib/games/milionar-map.ts` & `milionar-map.test.ts` — pure mappers from DB rows to `MilionarData` (self-contained types matching `MilionarData`, so `cumsevoteaza` does not need a `#v0.2.0` upgrade yet!)
  - `apps/web/lib/games/milionar-data.ts` — read-only `buildMilionarData(db)` (queries existing tables only; excludes annulled presidential rounds, Finance code 65, and non-person acting placeholders; zero migrations)
  - `tools/games/export-samples.ts` — add `milionar-sample.json` export target and run it against the dev DB to populate `jocuri_cumvoteaza/data/milionar-sample.json`

### Follow-Up (After Owner Playtests & Cuts `v0.2.0` on GitHub)
- Upgrade `cumsevoteaza/apps/web/package.json` to `github:ncmihai/jocuri_cumvoteaza#v0.2.0`.
- Add `/[locale]/jocuri/milionar` route (`page.tsx` + `MilionarClient.tsx`), add `"milionar"` to `SITE_GAMES` and `sitemap-data.ts`, and add E2E tests in `apps/web/e2e/games.e2e.ts`.

---

## 9. Left to the Builder

- Exact responsive layout details for the 10-rung ladder on narrow phones (320–480 px: e.g., compact progress strip + expandable `<details>` ladder so the question & A–D cards stay above the fold).
- Exact keyboard shortcut handling (optional `1–4` / `a–d` shortcuts when no input is focused, alongside standard Tab/Enter/Space).
- Exact Mulberry32 PRNG and question-template phrasing polish in `text.ts` (all passing `grading.test.ts` and `copy.test.ts`).
- Exact SQL query grouping for `presidential_decrees` (reusing `president-data.ts`'s decree-run logic) and `election_list_results` (reusing existing election loaders where possible).

---

## 10. Calls Made (Not Yet Discussed with the Owner)

1. **Game name & slug:** **„Milionarul politic”** (EN: **„Political Millionaire”**), slug `milionar`.
2. **Zero-friction start:** opens directly on Rung 1 (with a 1-line rules hint) rather than behind an extra splash screen.
3. **Safety nets at Rungs 3 (`5.000 lei`) and 7 (`100.000 lei`)** on the 10-rung ladder (`500`, `2.000`, `5.000 ★`, `10.000`, `25.000`, `50.000`, `100.000 ★`, `250.000`, `500.000`, `1.000.000 ★`).
4. **Keep `grading.test.ts` strictly untouched** by using clean factual wording (*„Exact” / „În realitate: …”*, *„Ai atins pragul maxim”*) instead of loosening the test regex.
5. **Scope for this round:** complete `jocuri_cumvoteaza` (`0.2.0` local, no push) + read-only dev-DB sample exporter in `cumsevoteaza` so the playground runs on real data; site page wiring waits for your playtest & `v0.2.0` release.
6. **Asset bundling via optimized WebP data-URIs (~110–140 kB total) + optional `assets` prop override**, generated during Phase 1 via Nano Banana, so `jocuri_cumvoteaza` stays zero-config in Vite, jsdom, and Next.js standalone under the existing CSP.
7. **Keep `GameStyle` as `"board" | "noir"`** (`style: "board"` in registry) and scope the fused emerald–burgundy–brass look under `.jc-milionar` so `cumsevoteaza`'s hub card code needs no type change.
8. **Expand party-lineage questions beyond strict 1→1 renames** (include `party_merged`, `party_absorbed`, `party_split` so milestones like `PDSR + PSDR → PSD` 2001 appear) and add **government coalition composition** questions so Tier 2 has rich variety alongside the 1 adopted censure motion currently in the DB.
9. **Exclude Finance code `65` (*Acțiuni generale*) from sectoral ministry budget questions**, so real sectoral ministries compete cleanly and two Finance rows never appear side by side as competing choices.
10. **Normalize consecutive cabinets under the same PM & filter out acting/provisional cabinets** (`acting: true`, `CFSN provizoriu`) so PM and tenure-duration questions are never skewed by combined DB rows (`Boc I-II` vs. `Ponta I–IV`).
