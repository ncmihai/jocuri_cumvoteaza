# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Package scaffold: ESM build with tsup, Vitest, TypeScript.
- Game registry (`GAMES`) and shared types (`Locale`, `Text`, `GameMeta`, `GameStyle`).
- Data contract for the coalition game (`CoalitionHistoryData`, `CoalitionSimData` and related types).
- Local playground (`npm run playground`, a dev tool that is not part of the package): runs the games on the sample files, with an RO/EN switch.
- Real sample data in `data/` (two history legislatures and one election) with their origin and terms in `data/SOURCES.md`.
- `README.md` (Romanian, then English), `CONTRIBUTING.md` and a README for the Coaliția game.
- Coaliția: the unaffiliated, the minorities and the rest of the lists are named in the page's language, whatever name the data carries; when the data has no list of ministries for a day, the cabinet step says so in one line and the prime-minister pick still works.
- The copy test also checks the docs, the samples and the playground for the cedilla; `npm run typecheck` also checks the playground.
- A shared test checks the `text.ts` of every game (and the registry's titles and blurbs) for words that grade; a test checks the sums of the sample files and opens the game on them in both languages.
- The playground serves the site's Bricolage Grotesque and Inter from `playground/fonts/` (with their licences), and loads nothing from another host.
