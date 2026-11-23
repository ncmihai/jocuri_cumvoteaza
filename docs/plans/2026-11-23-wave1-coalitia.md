# Wave 1 (hub, visual kit, Coaliția) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Release `jocuri-cumvoteaza` 0.1.0 (registry, cardboard kit, Coaliția with modes Istoric and Simulare) and show it on cumvoteaza at `/ro|en/jocuri` and `/ro|en/jocuri/coalitie`.

**Architecture:** Two repositories. `jocuri_cumvoteaza` (this one, public later, MIT) holds pure React components that receive typed data and never touch a database or the network. `cumsevoteaza` (the site, private) builds that data from Neon with read-only loaders, renders the pages, and depends on a packed release of this package.

**Tech Stack:** TypeScript 5, React 19 (peer), tsup (build), Vitest + Testing Library + jsdom (tests), Vite (playground only). Site: Next.js 16, Tailwind 4, Vitest, Playwright, npm workspaces, Drizzle.

**Spec:** `cumsevoteaza/docs/UI.md`, section "Jocuri: mini-games (D-121 …)", and D-121 in `cumsevoteaza/docs/DECISIONS.md`. Read both before any task.

Paths below: `G/` = `/Users/ncmihai/Desktop/SITE CWN/jocuri_cumvoteaza/`, `S/` = `/Users/ncmihai/Desktop/SITE CWN/cumsevoteaza/`.

## Global Constraints

- Neutrality (the owner's line): no party looks favoured or mocked. No copy names or describes a specific party; games compute, never grade ("bună/rea", scores, stars are forbidden); humour targets the player or the situation only.
- Party order everywhere: seats descending, then `shortName` with `localeCompare(…, "ro")`. Party colour: the site's `color` from the data; fallback `#8e8ca8` when missing.
- Every tie-break is a fixed rule that ignores input order (higher votes, then `id` ascending).
- No free text reaches the JPG: only names from the data plus "Partid nou A", "Partid nou B", "Partid nou C" (EN "New party A/B/C"), at most three.
- Romanian diacritics with the comma below (ș ț Ș Ț), never the cedilla (ş ţ). A test enforces it on every copy file.
- Every visible string exists in `ro` and `en`.
- Accessibility: every action works with the keyboard; toggles are `<button aria-pressed>`, sliders are `<input type="range">` with a `<label>`, roles are radio groups; colour is never the only signal (seat numbers beside every colour).
- No sideways scroll at 320, 360, 375, 768, 854, 1024, 1280, 1920 px (`FITTING_WIDTHS` in `S/apps/web/e2e/support.ts`).
- Kit CSS: every class starts `jc-`, every variable `--jc-`; no global selectors (no `body`, `*`, bare tags).
- Package: `name` `jocuri-cumvoteaza`, `version` `0.1.0`, `license` `MIT`, ESM only, `react` and `react-dom` `^19` as peer dependencies, no runtime dependencies.
- Site: read-only database access, no migration, no production write. Tests touch no network and no database (stub them). Never run `npm run prod`.
- Commits: explicit paths only (`git add <paths>`), never `git add -A`; another session may share `S/`. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Pushing the site, creating the GitHub repo and making it public are the owner's go; no task does them.

## Review Focus

1. A date outside the chosen legislature, or a legislature with no seat data: the page clamps the date to the legislature and says plainly when there is no data; no crash, no zero-seat majority. (Task 7 test `clampDate`, Task 10 e2e.)
2. Sliders that would push the sum of shares over 100%: the move stops at the remaining share. (Task 5 test "caps at 100".)
3. Every list under the threshold, or a coalition of zero seats: outcome "fails", ministry shares do not divide by zero. (Task 2 tests `dhondt` all-zero, `shareMinistries` empty.)
4. D'Hondt ties: the result does not depend on the order parties arrive in. (Task 2 test "order-independent".)
5. A party without a colour in the database: drawn in `#8e8ca8` with its name and seats visible. (Task 3 test `partyColor`.)

---

### Task 1: Repository scaffold and data contract

**Files:**
- Create: `G/package.json`, `G/tsconfig.json`, `G/tsup.config.ts`, `G/vitest.config.ts`, `G/.gitignore` (`node_modules`, `dist`, `*.tgz`, `playground/dist`), `G/LICENSE` (MIT, "Copyright (c) 2026 ncmihai"), `G/CHANGELOG.md`, `G/src/index.ts`, `G/src/types.ts`, `G/src/registry.ts`, `G/src/games/coalitie/types.ts`
- Test: `G/src/registry.test.ts`, `G/src/copy.test.ts`

**Interfaces:**
- Produces (`src/types.ts`):
  ```ts
  export type Locale = "ro" | "en";
  export interface Text { ro: string; en: string }
  export type GameStyle = "board" | "noir";
  export interface GameMeta { slug: string; title: Text; blurb: Text; minutes: number; style: GameStyle; since: string /* package version */ }
  ```
- Produces (`src/registry.ts`): `export const GAMES: readonly GameMeta[]` with one entry `{ slug: "coalitie", title: { ro: "Coaliția", en: "The coalition" }, minutes: 3, style: "board", since: "0.1.0", blurb: … }`.
- Produces (`src/games/coalitie/types.ts`):
  ```ts
  export interface SeatParty { id: string; shortName: string; name: string; color: string | null; deputies: number; senators: number; kind: "party" | "minorities" | "unaffiliated" }
  export interface Legislature { id: string; label: string; startsOn: string; endsOn: string | null }
  export interface RealGovernment { slug: string; name: string; startsOn: string; endsOn: string | null; primeMinister: string; governingPartyIds: string[]; supportPartyIds: string[]; technocratic: boolean; investiture?: { date: string; for: number; against: number } ; url: string }
  export interface CoalitionHistoryData {
    legislature: Legislature; legislatures: Legislature[]; date: string;
    seatsOccupied: { deputies: number; senate: number }; parties: SeatParty[];
    ministries: Array<{ id: string; name: Text }>; technocratAllowed: boolean;
    governments: RealGovernment[]; sources: Array<{ label: string; url: string }>;
  }
  export interface SimList { id: string; shortName: string; name: string; color: string | null; allianceMembers: number /* 1 = single party */; share: number /* % national, deputies list */; realSeats: { deputies: number; senate: number } }
  export interface CoalitionSimData {
    election: { id: string; heldOn: string; legislatureLabel: string }; seatsTotal: { deputies: number; senate: number };
    minoritySeats: number; lists: SimList[] /* lists ≥ 1%; the rest summed into one entry id "other" */; sources: Array<{ label: string; url: string }>;
    elections: Array<{ id: string; heldOn: string; legislatureLabel: string }> /* parliamentary elections available as a base, newest first */;
  }
  ```
- `src/index.ts` re-exports `GAMES`, the types above, and (from later tasks) `CoalitieIstoric`, `CoalitieSimulare`.

- [ ] **Step 1:** `git init` in `G/`; write `package.json` (`"type": "module"`, `"exports": { ".": { "types": "./dist/index.d.ts", "import": "./dist/index.js" }, "./styles.css": "./dist/styles.css" }`, `"files": ["dist", "LICENSE", "README.md", "CHANGELOG.md"]`, scripts `build` (tsup + copy `src/kit/kit.css` to `dist/styles.css`), `test` (`vitest run`), `typecheck` (`tsc --noEmit`), `prepare` (`npm run build`), `playground` (`vite playground`)); devDependencies: typescript, tsup, vitest, jsdom, @testing-library/react, @testing-library/user-event, react, react-dom, @types/react, @types/react-dom, vite, @vitejs/plugin-react. `npm install`.
- [ ] **Step 2: Write the failing tests.** `registry.test.ts`: slugs unique and match `/^[a-z0-9-]+$/`; every `title`/`blurb` has non-empty `ro` and `en`; `since` matches `package.json` version or an earlier semver. `copy.test.ts`: read every `src/**/*.ts(x)` file as text and `expect(text).not.toMatch(/[şţŞŢ]/)`.
- [ ] **Step 3:** Run `npm test`. Expected: FAIL (registry missing).
- [ ] **Step 4:** Write `types.ts`, `registry.ts`, `games/coalitie/types.ts`, `index.ts`. `CHANGELOG.md` in Keep a Changelog form with an `## [Unreleased]` section.
- [ ] **Step 5:** Run `npm test && npm run typecheck`. Expected: PASS.
- [ ] **Step 6:** Commit `package.json package-lock.json tsconfig.json tsup.config.ts vitest.config.ts .gitignore LICENSE CHANGELOG.md src docs` — "Scaffold, registry and the Coaliția data contract".

### Task 2: Coaliția arithmetic

**Files:**
- Create: `G/src/games/coalitie/logic.ts`
- Test: `G/src/games/coalitie/logic.test.ts`

**Interfaces:**
- Consumes: `SeatParty`, `SimList` (Task 1).
- Produces:
  ```ts
  export function majorityOf(total: number): number                       // floor(total/2)+1
  export type Role = "coalition" | "support" | "opposition";
  export type Outcome = "majority" | "minority-supported" | "fails";
  export function investitureOutcome(seats: Record<string, number>, roles: Record<string, Role>, total: number): { outcome: Outcome; coalition: number; withSupport: number; needed: number }
  export function dhondt(weights: Record<string, number>, seats: number): Record<string, number>
  export function thresholdFor(allianceMembers: number): number           // 5, 8, 9, 10, 10…
  export function seatsFromShares(lists: Array<Pick<SimList, "id" | "share" | "allianceMembers">>, seats: number): Record<string, number>
  export function shareMinistries(coalitionSeats: Record<string, number>, ministryCount: number): Record<string, number>
  export function autoAssign(ministryIds: string[], coalitionSeats: Record<string, number>): Record<string, string> // ministryId -> partyId
  export function sortParties<T extends { shortName: string }>(parties: T[], seatsOf: (p: T) => number): T[]
  ```
- `dhondt` tie-break on equal quotients: the higher original weight wins; equal weights → `id` ascending. `seatsFromShares` gives seats only to lists with `share >= thresholdFor(allianceMembers)` and never to id `"other"`. `autoAssign` walks the D'Hondt quotient sequence and gives the next ministry in `ministryIds` order to the party whose quotient comes next.
- Threshold values (verify against the current Law 208/2015 art. 94 before release; change the constants and the test together if the law differs): 1 member → 5; 2 → 8; 3 → 9; ≥4 → 10.

- [ ] **Step 1: Write the failing tests** (`logic.test.ts`):
  - `majorityOf(465) === 233`, `majorityOf(331) === 166`, `majorityOf(134) === 68`.
  - `dhondt({ A: 100, B: 80, C: 30 }, 7)` equals `{ A: 3, B: 3, C: 1 }`.
  - order-independent: `dhondt({ C: 30, B: 80, A: 100 }, 7)` deep-equals the same; tie `dhondt({ b: 10, a: 10 }, 1)` equals `{ a: 1, b: 0 }`.
  - all-zero: `dhondt({ A: 0, B: 0 }, 5)` equals `{ A: 0, B: 0 }` (no seats given, no throw).
  - `thresholdFor(1) === 5`, `(2) === 8`, `(3) === 9`, `(4) === 10`, `(6) === 10`.
  - `seatsFromShares([{id:"A",share:4.9,allianceMembers:1},{id:"B",share:60,allianceMembers:1},{id:"C",share:35.1,allianceMembers:1}], 100)`: `A` is 0, `B + C === 100`.
  - alliance of 2 at 7.9 gets 0, at 8.0 gets > 0; id `"other"` with share 30 gets 0.
  - `investitureOutcome({A:200,B:40,C:10},{A:"coalition",B:"support",C:"opposition"},465)` → `{ outcome: "minority-supported", coalition: 200, withSupport: 240, needed: 233 }`; with `A:233` coalition → `"majority"`; with `A:100,B:40` → `"fails"`.
  - `shareMinistries({}, 18)` equals `{}`; `shareMinistries({A:150,B:90}, 16)` equals `dhondt({A:150,B:90},16)`.
  - `autoAssign(["m1","m2","m3"], {A:2,B:1})` equals `{ m1: "A", m2: "A", m3: "B" }` (quotients A 2, then A 1 and B 1 tie, resolved by the higher original weight: A, then B).
  - `sortParties` orders by seats desc then `shortName` with `localeCompare("ro")` ("Ș" sorts after "S").
- [ ] **Step 2:** `npx vitest run src/games/coalitie/logic.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3:** Implement `logic.ts` to the signatures above.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Commit `src/games/coalitie/logic.ts src/games/coalitie/logic.test.ts` — "Coaliția arithmetic: majority, D'Hondt, thresholds, ministries".

### Task 3: Cardboard kit and hemicycle

**Files:**
- Create: `G/src/kit/kit.css`, `G/src/kit/hemicycle.ts`, `G/src/kit/Hemicycle.tsx`, `G/src/kit/color.ts`, `G/src/kit/Box.tsx`
- Test: `G/src/kit/hemicycle.test.ts`, `G/src/kit/kit.test.ts`

**Interfaces:**
- Produces: `hemicycleLayout(total: number, rows?: number): Array<{ x: number; y: number; r: number }>` and `HEMICYCLE_BOX` (port of `S/apps/web/lib/hemicycle.ts`, same output for the same input; credit the source file in a comment); `<Hemicycle seats={Array<{ color: string; label: string; count: number }>} total={number} title={string} />` (SVG with `role="img"` and an `aria-label` listing each label and count); `partyColor(color: string | null): string` (fallback `#8e8ca8`); `<Box style="board" | "noir" as?="section" title={string}>` (a framed panel).
- `kit.css` variables (board): `--jc-paper: #f4ecd8; --jc-ink: #14122b; --jc-line: 3px; --jc-shadow: 6px 6px 0 var(--jc-ink); --jc-brand: #4338ca; --jc-pick: #fde047; --jc-radius: 6px;` headings `font-family: var(--jc-font-display, inherit)`, uppercase, weight 800. Noir variables are declared (`--jc-noir-bg: #1a1714; --jc-noir-paper: #efe6d2; --jc-noir-stamp: #b91c1c`) but no noir component ships in wave 1. All rules scoped under `.jc-root`.

- [ ] **Step 1: Write the failing tests.** `hemicycle.test.ts`: `hemicycleLayout(331).length === 331`, `hemicycleLayout(465).length === 465`, every seat inside `HEMICYCLE_BOX`; for `total = 330` the output equals the site's (copy three seat coordinates from running the site's function as a fixture). `kit.test.ts`: `partyColor(null) === "#8e8ca8"`; every class selector in `kit.css` starts `.jc-`; the file has no selector without a `.jc-` class.
- [ ] **Step 2:** Run `npx vitest run src/kit`. Expected: FAIL.
- [ ] **Step 3:** Implement the files.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit `src/kit` — "Cardboard kit and hemicycle".

### Task 4: Coaliția, mode Istoric

**Files:**
- Create: `G/src/games/coalitie/CoalitieIstoric.tsx`, `G/src/games/coalitie/text.ts`, `G/src/games/coalitie/__fixtures__/istoric.ts`
- Test: `G/src/games/coalitie/CoalitieIstoric.test.tsx`

**Interfaces:**
- Consumes: Task 1 types, Task 2 logic, Task 3 kit.
- Produces: `<CoalitieIstoric data={CoalitionHistoryData} locale={Locale} onPick={(legislatureId: string, date: string) => void} />`. The component owns coalition, cabinet and prime-minister state; changing legislature or date calls `onPick` (the site navigates, the playground swaps fixtures).
- `text.ts`: `export const T = { … } satisfies Record<string, Text>` holding every string of both modes; result lines are built from numbers only, e.g. ro `"Coaliția are {n} din {needed} voturi necesare la învestire."`.
- Screen order: picker (legislature select, date input with `min`/`max` = legislature range) → party chips (buttons, `aria-pressed`) with the hemicycle and the joint-sitting line `coalition / needed` as headline, each chamber's majority as a smaller line → cabinet (shown when the coalition has ≥1 party): "Împarte automat" (`autoAssign`), one `<select>` per ministry listing coalition parties plus "Tehnocrat" only when `technocratAllowed`; the readout per party "x% din ministere · y% din mandatele coaliției" → prime minister `<select>` (coalition parties, plus "Tehnocrat" when allowed) → "Arată ce s-a întâmplat": the `governments` whose dates overlap `date`, each with prime minister, parties, investiture numbers when present, a link to `url`, and `sources`.
- Fixture `istoric.ts`: a made-up legislature with parties ids `p1…p5` (seats 100/80/60/40/30 deputies, 40/30/25/20/15 senators), a minorities entry (17/0) and an unaffiliated entry (5/2); 4 ministries; one government; `technocratAllowed: false`. Names "Partidul Unu…Cinci" (fictional, never real names in fixtures).

- [ ] **Step 1: Write the failing tests:**
  - renders chips in `sortParties` order;
  - pressing p1 and p2 shows the headline with `180 + 70 = 250` coalition votes and "majoritate" status when `needed` ≤ 250 (fixture total chosen so `needed = majorityOf(total occupied deputies + senate)`), and the negative status otherwise;
  - the minorities chip can be pressed and counts;
  - no option with text "Tehnocrat" exists when `technocratAllowed` is false; it exists when true;
  - "Împarte automat" fills every ministry select with a coalition party;
  - changing the date input calls `onPick("leg-id", "<new date>")`;
  - "Arată ce s-a întâmplat" reveals the government name and its link;
  - every chip, select and button is reachable with `userEvent.tab()`.
- [ ] **Step 2:** `npx vitest run src/games/coalitie/CoalitieIstoric.test.tsx`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit — "Coaliția: mode Istoric".

### Task 5: Coaliția, mode Simulare

**Files:**
- Create: `G/src/games/coalitie/CoalitieSimulare.tsx`, `G/src/games/coalitie/__fixtures__/simulare.ts`, `G/src/games/coalitie/Coalitie.tsx`
- Modify: `G/src/games/coalitie/text.ts`, `G/src/index.ts`
- Test: `G/src/games/coalitie/CoalitieSimulare.test.tsx`

**Interfaces:**
- Produces: `<CoalitieSimulare data={CoalitionSimData} locale={Locale} onPickElection={(electionId: string) => void} />` (a select over `data.elections`, default the newest: the "last legislature" quick start); `<Coalitie mode="istoric" | "simulare" history={CoalitionHistoryData} sim={CoalitionSimData} locale onPick onMode={(m) => void} />` (a two-tab switch, tabs are `role="tab"`); both exported from `index.ts`.
- State per list: `share`, `seatsTyped?: { deputies?: number; senate?: number }`, `role: Role`. Start: shares = `share`, seats = `realSeats`, badge hidden. First slider change → all seats from `seatsFromShares` per chamber (`seatsTotal.<chamber> - minoritySeats` for deputies, `seatsTotal.senate` for senate), badge "aproximare" shown with one line on the method; "Înapoi la rezultatul real" restores start. Typed seats override that list's computed seats. Each list has a small number input "partide în alianță" (1–6, default `allianceMembers`) that feeds `thresholdFor`. Minorities appear as a fixed block with `minoritySeats` deputies and a role selector. "Adaugă partid nou" adds "Partid nou A/B/C" (share 0, no colour → fallback), disabled after three. Outcome with `investitureOutcome` on joint totals (`seatsTotal.deputies + seatsTotal.senate`).
- Fixture `simulare.ts`: lists `l1…l4` fictional, shares 40/30/20/6, one `other` 4, `minoritySeats: 17`, `seatsTotal { deputies: 330, senate: 136 }`.

- [ ] **Step 1: Write the failing tests:**
  - initial seats equal `realSeats`, no badge;
  - moving `l1`'s slider shows the badge and seats equal `seatsFromShares` output;
  - caps at 100: with shares summing 100, raising `l1` by 5 leaves its value unchanged (the slider's `max` = its share + remaining);
  - setting roles l1 coalition, l2 support (seats such that coalition < needed ≤ coalition + support) shows the "minority-supported" line;
  - "Înapoi la rezultatul real" hides the badge and restores seats;
  - a fourth "Adaugă partid nou" is disabled after three;
  - setting a 7% list's "partide în alianță" to 2 drops its computed seats to 0;
  - choosing another election in the select calls `onPickElection(id)`;
  - `Coalitie` switches modes via the tabs and calls `onMode`.
- [ ] **Step 2:** Run the test file. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run again. Expected: PASS.
- [ ] **Step 5:** Commit — "Coaliția: mode Simulare and the mode switch".

### Task 6: JPG export

**Files:**
- Create: `G/src/kit/export-image.ts`
- Modify: `G/src/games/coalitie/CoalitieSimulare.tsx` (a "Salvează imaginea" button)
- Test: `G/src/kit/export-image.test.ts`

**Interfaces:**
- Produces: `imageModel(input: { title: string; lines: string[]; seats: Array<{ color: string; label: string; count: number }>; total: number; footer: string }): { width: 1200; height: 630; blocks: … }` (pure layout), `drawImage(model, ctx: CanvasRenderingContext2D): void`, `downloadJpg(canvas: HTMLCanvasElement, filename: string): void` (`canvas.toBlob(…, "image/jpeg", 0.92)`).
- Footer text fixed: ro `"cumvoteaza.ncmihai.dev/jocuri · simulare, nu rezultat real"`, en `"cumvoteaza.ncmihai.dev/jocuri · a simulation, not a real result"`. Fonts drawn with the page's computed `--jc-font-display` or `sans-serif`.

- [ ] **Step 1: Write the failing test:** `imageModel` returns width 1200 and height 630; its text blocks contain only the given labels, the footer and the outcome line; labels are truncated with "…" past 28 characters.
- [ ] **Step 2:** Run it. Expected: FAIL.
- [ ] **Step 3:** Implement; wire the button (disabled while drawing).
- [ ] **Step 4:** Run it. Expected: PASS. Then in the playground (Task 8) save one image and look at it.
- [ ] **Step 5:** Commit — "JPG export of a simulation".

### Task 7: Site loaders and the sample export

**Files (site, `S/`):**
- Modify: `S/apps/web/lib/composition-data.ts` — extract the body of `tryDatabaseCurrentComposition` into `export async function getCompositionOnDate(mode: CompositionMode, asOf: string): Promise<CompositionPageData | undefined>`; the current function calls it with today.
- Create: `S/apps/web/lib/games/coalitie-data.ts`, `S/apps/web/lib/games/coalitie-map.ts`, `S/tools/games/export-samples.ts`
- Test: `S/apps/web/lib/games/coalitie-map.test.ts`

**Interfaces:**
- Produces (`coalitie-map.ts`, pure):
  `clampDate(date: string | undefined, legislature: Legislature): string` (missing → `startsOn`; before start → start; after end or after today → the earlier of end and today);
  `toSeatParties(composition: CompositionPageData): SeatParty[]` (groups summed per party per chamber; the minorities' group → `kind "minorities"`; members without a group → one `kind "unaffiliated"` entry);
  `toSimData(rows: Array<{ chamber: string; listName: string; partyId: string | null; votes: number; mandates: number }>, parties: Map<string, { shortName; name; color }>, election, seatCounts): CoalitionSimData` (national shares from the deputies rows; lists < 1% summed into `other`; `minoritySeats` = Chamber legal seats − the sum of list mandates in the deputies rows, never negative).
- Produces (`coalitie-data.ts`, server-only, cached with `unstable_cache`, tags `composition`, `governments`): `getCoalitionHistoryData(legislatureId: string, date?: string): Promise<CoalitionHistoryData | undefined>`; `getCoalitionSimData(electionId?: string /* default newest parliamentary */): Promise<CoalitionSimData | undefined>`. Sources: legislatures, governments (+ `government_party_alignments`, `government_formation_attempts`, investiture vote via `governments.investiture_vote_id` when present), `ministry_incarnations` active on the date (sorted by name, `ro`), technocrat rule = some government of the legislature has `PRIME_MINISTER_PARTY[slug] === "independent"` (`S/apps/web/lib/prime-minister-party.ts`), `election_list_results` + `chamberSeatCountsByLegislature`.
- `export-samples.ts`: `npx tsx tools/games/export-samples.ts --out=../jocuri_cumvoteaza/data` writes `coalitie-istoric-2020-2024.json`, `coalitie-istoric-2024-2028.json`, `coalitie-simulare-parl-2024.json` from the dev database (never production) and prints their sizes.

- [ ] **Step 1: Write the failing tests** (`coalitie-map.test.ts`, no DB): `clampDate(undefined, {startsOn:"2020-12-21",endsOn:"2024-12-20"})` → `"2020-12-21"`; `"2030-01-01"` → `"2024-12-20"`; `toSeatParties` on a hand-built `CompositionPageData` (two groups of one party in the Chamber, one in the Senate, one member with no group, a minorities group) gives one party entry with summed seats, one `minorities`, one `unaffiliated`; `toSimData` with rows giving 2024-like sums: a list at 0.8% lands in `other`, `minoritySeats === 331 - Σ mandates` and never < 0.
- [ ] **Step 2:** `cd S/apps/web && npx vitest run lib/games/coalitie-map.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the map, then the loaders, then the refactor of `composition-data.ts` (no behaviour change: `npx vitest run lib/composition-summary.test.ts` still passes).
- [ ] **Step 4:** Run both test files. Expected: PASS. Run `npm run typecheck` at `S/`. Expected: clean.
- [ ] **Step 5:** Run the export against dev. Expected: three files, each under 200 kB. Check by eye that the 2024 joint-sitting totals match the composition page.
- [ ] **Step 6:** Commit in `S/` the listed paths only — "Jocuri: Coaliția loaders and the sample export (D-121)".

### Task 8: Playground, samples and docs

**Files:**
- Create: `G/playground/index.html`, `G/playground/main.tsx`, `G/data/SOURCES.md`, `G/README.md`, `G/CONTRIBUTING.md`
- Add: `G/data/*.json` from Task 7

**Interfaces:**
- Playground: lists `GAMES`, opens a game with the JSON samples, a ro/en switch, swaps samples on `onPick` (only the exported legislatures).
- `SOURCES.md`: per file, the origin (Chamber/Senate composition from cdep.ro/senat.ro via cumvoteaza; BEC results; ministries), the licence or reuse terms as the site's methodology page states them, the export date, and the line "Mostre mici; setul complet e pe cumvoteaza.ncmihai.dev" (D-120: no copy of the dataset).
- `README.md`: RO then EN; what it is, `npm install`, `npm run playground`, how the site uses it, link to CONTRIBUTING.
- `CONTRIBUTING.md`: adding a game = one folder `src/games/<slug>/` (component, `types.ts`, `text.ts`, `logic.ts` with tests, README) + one `GAMES` entry + a sample in `data/`; the neutrality rules copied verbatim from the spec's anti-goals; the diacritics rule; the CHANGELOG rule.

- [ ] **Step 1:** Write the files; `npm run playground`; play both modes on each sample at 375 px and 1280 px; save one JPG.
- [ ] **Step 2:** `npm test && npm run typecheck && npm run build`. Expected: all pass; `dist/index.js`, `dist/index.d.ts`, `dist/styles.css` exist.
- [ ] **Step 3:** Commit — "Playground, real samples and the docs".

### Task 9: Release 0.1.0 (local)

- [ ] **Step 1:** Move `[Unreleased]` to `## [0.1.0] - <date>` in `CHANGELOG.md` (Added: registry, kit, hemicycle, Coaliția Istoric and Simulare, JPG export, samples).
- [ ] **Step 2:** `npm pack`. Expected: `jocuri-cumvoteaza-0.1.0.tgz`, containing only `dist/`, `LICENSE`, `README.md`, `CHANGELOG.md`, `package.json` (`tar -tzf` to check).
- [ ] **Step 3:** Commit `CHANGELOG.md`; `git tag -a v0.1.0 -m "0.1.0: registry, kit, Coaliția"`. No remote yet.

### Task 10: Site pages and navigation

**Files (site, `S/`):**
- Modify: `S/apps/web/package.json` (dependency `"jocuri-cumvoteaza": "file:../../../jocuri_cumvoteaza/jocuri-cumvoteaza-0.1.0.tgz"`), `S/apps/web/lib/site-nav.ts`, `S/apps/web/lib/site-nav.test.ts`, `S/apps/web/lib/sitemap-data.ts`, `S/apps/web/e2e/` (the responsive and accessibility page lists)
- Create: `S/apps/web/app/[locale]/jocuri/page.tsx`, `S/apps/web/app/[locale]/jocuri/coalitie/page.tsx`, `S/apps/web/app/[locale]/jocuri/coalitie/CoalitieClient.tsx`, `S/apps/web/app/[locale]/jocuri/GameBox.tsx`

**Interfaces:**
- `site-nav.ts`: section `games: { label: T("Jocuri","Games"), hint: T("Mini-jocuri cu datele site-ului: coaliții, guverne, bani","Mini-games with the site's data: coalitions, governments, money"), menu: "section", tabs: [{ key: "hub", href: "/jocuri", label: T("Toate jocurile","All games") }, { key: "coalitie", href: "/jocuri/coalitie", label: T("Coaliția","The coalition") }] }` and a group `{ key: "games", label: T("Jocuri","Games"), sections: ["games"], blurb: … }` placed before `about`. If the menu no longer fits at 1280 px, put the section in the `elections` group instead and record that in the spec's "Calls" list.
- `jocuri/page.tsx`: `<SectionTabs locale section="games" current="hub" />`, then one `GameBox` per `GAMES` entry, linking to `/<locale>/jocuri/<slug>`; metadata title "Jocuri" / "Games".
- `jocuri/coalitie/page.tsx`: reads `searchParams` `mod` (`istoric` default | `simulare`), `legislatura` (default: the newest legislature), `data`, `alegeri` (default: the newest parliamentary election); loads `getCoalitionHistoryData` and `getCoalitionSimData`; renders a clear "Nu avem date pentru această legislatură." box when undefined; passes data to `CoalitieClient` (`"use client"`, renders `<Coalitie>`, `onPick`/`onMode`/`onPickElection` → `router.push` with the new search params; `alegeri` carries the election id). Imports `jocuri-cumvoteaza/styles.css`. `generateMetadata` and an Open Graph image line.
- Both paths added to `STATIC_PATHS` and to the site-nav test's `wanted` list.

- [ ] **Step 1: Write the failing tests:** extend `site-nav.test.ts` (`/jocuri` and `/jocuri/coalitie` each in exactly one section; `menuEntries("games","ro")` equals `[{ label: "Jocuri", href: "/ro/jocuri", hint: expect.stringContaining("Mini-jocuri") }]`); add both pages to the responsive (`FITTING_WIDTHS`) and accessibility e2e lists, plus one e2e journey: open `/ro/jocuri/coalitie?legislatura=<2020 id>&data=2030-01-01`, see the date clamped to the end of the legislature, press two chips, see the headline change, switch to Simulare, move a slider, see "aproximare".
- [ ] **Step 2:** `npx vitest run lib/site-nav.test.ts`. Expected: FAIL.
- [ ] **Step 3:** `npm install` at `S/`; implement the pages and the nav.
- [ ] **Step 4:** `npm run verify` at `S/`. Expected: green. `npm run test:responsive` (against `npm run dev`). Expected: green, including the new journey.
- [ ] **Step 5:** Commit in `S/` the listed paths and `package-lock.json` — "Jocuri: the hub and Coaliția pages (D-121)".

### Task 11: Close the wave (docs; the owner's steps)

- [ ] **Step 1:** `S/docs/PLAN.md`: a row for D-121 wave 1 (built, what is left for the owner); `S/docs/UI.md` "Calls I made": add any call taken during the build. `S/CHANGELOG.md` entry per CLAUDE.md "Releases" (Web; Docs and decisions). Commit those paths.
- [ ] **Step 2:** Hand the owner, in this order: (1) create the GitHub repo `ncmihai/jocuri_cumvoteaza` and push `main` and `v0.1.0`, then make it public; (2) switch `S/apps/web/package.json` to `"jocuri-cumvoteaza": "github:ncmihai/jocuri_cumvoteaza#v0.1.0"`, `npm install`, `npm run verify` (an agent may do this step once (1) is done); (3) push the site (`main`) and the site tag; (4) check `https://cumvoteaza.ncmihai.dev/ro/jocuri` and `/en/jocuri/coalitie` live.
