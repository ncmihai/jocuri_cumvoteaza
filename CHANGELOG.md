# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-16

### Added

- Milionarul politic (Political Millionaire): a 10-rung trivia game on public Romanian political records (presidents, governments, elections, censure motions, party history and sectoral ministry budgets), with two safety nets, three lifelines (50:50, archive clue, swap question), an optional `extraQuestions` hook, and illustrated stage and medallion assets.

## [0.1.0] - 2026-11-24

### Added

- Package scaffold: ESM build with tsup, Vitest, TypeScript.
- Game registry (`GAMES`) and shared types (`Locale`, `Text`, `GameMeta`, `GameStyle`).
- Cardboard kit (`src/kit`, `styles.css`): the shared `Box` and `Hemicycle` components for the games' pages.
- Hemicycle: the parliament's seats drawn as a semicircle, shared by the coalition games.
- Coaliția, mode Istoric: a past legislature on the day chosen, with its parties, groups, cabinet and prime-minister pick.
- Coaliția, mode Simulare: start from a real election's shares and seats, move vote-share sliders or type seats (seats recomputed with a stated approximation: legal thresholds, national D'Hondt), and give each list a role (coalition, support, opposition) so minority governments are possible.
- JPG export of a simulation (`export-image`), so a result can be shared as an image.
- Data contract for the coalition game (`CoalitionHistoryData`, `CoalitionSimData` and related types).
- Local playground (`npm run playground`, a dev tool that is not part of the package): runs the games on the sample files, with an RO/EN switch.
- Real sample data in `data/` (two history legislatures and one election) with their origin and terms in `data/SOURCES.md`.
- `README.md` (Romanian, then English, with the install line and a note that the components are client components), `CONTRIBUTING.md` and a README for the Coaliția game.
- Coaliția, mode Istoric: the last day to pick is the earlier of the legislature's end and today; a government is in office up to, but not including, its end day; the reveal says "technocratic" only when no party governed, and otherwise only that the prime minister was not a party member.
- Coaliția: the unaffiliated, the minorities and the rest of the lists are named in the page's language, whatever name the data carries; when the data has no list of ministries for a day, the cabinet step says so in one line and the prime-minister pick still works.
- The copy test also checks the docs, the samples and the playground for the cedilla; `npm run typecheck` also checks the playground.
- A shared test checks the `text.ts` of every game (and the registry's titles and blurbs) for words that grade; a test checks the sums of the sample files and opens the game on them in both languages.
- The playground serves the site's Bricolage Grotesque and Inter from `playground/fonts/` (with their licences), and loads nothing from another host.
