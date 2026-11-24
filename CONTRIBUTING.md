# Contributing to jocuri-cumvoteaza

Thank you for wanting to add or fix a game. This package holds small, neutral mini-games about Romanian politics, built on public data and used by [cumvoteaza.ncmihai.dev](https://cumvoteaza.ncmihai.dev). Read the neutrality rules below first: they decide what a game may say.

## Set up

```sh
npm install
npm run playground   # runs the games on the samples in data/, with an RO/EN switch
npm test             # Vitest, jsdom, no network
npm run typecheck
npm run build        # dist/index.js, dist/index.d.ts, dist/styles.css
```

Run `npm test && npm run typecheck && npm run build` before you send a change.

## Adding a game

A game is one folder, one registry line and one sample.

1. **One folder, `src/games/<slug>/`**, with a lowercase slug of letters, digits and hyphens:
   - the component (`<Name>.tsx`): it takes the data and the `locale` as props, never fetches anything, and asks the page to do the navigating (`onPick`-style callbacks);
   - `types.ts`: the data contract, the shape the site's loader fills;
   - `text.ts`: every visible string, as an exported object of `{ ro, en }` pairs (the shared grading test loads it);
   - `logic.ts`: the pure arithmetic, with `logic.test.ts` next to it;
   - `README.md`: what the game shows, what data it needs and how it computes.
2. **One registry line** in `src/registry.ts` (`GAMES`): `slug`, `title` and `blurb` in `ro` and `en`, `minutes`, `style` (`"board"` or `"noir"`) and `since` (the version that first ships it). Export the component and its data types from `src/index.ts`.
3. **A sample in `data/`**, small and real, with its origin, terms of reuse and export date added to `data/SOURCES.md`. Every number in a game comes from the site's data, or from a sample file of the same data, with its source. The samples are not a copy of the dataset: keep each file small enough to read (the Coaliția ones are under 12 kB).

To try the game in the playground, add its slug to `MOUNTS` in `playground/main.tsx`. A game with no mount is still listed there.

### Building the component

- Use the kit in `src/kit/`: its CSS classes all start with `jc-` and its variables with `--jc-`. No global selectors (no `body`, `*` or bare tags), so the stylesheet is safe next to any site.
- Every action works with the keyboard. Toggles are `<button aria-pressed>`, sliders are `<input type="range">` with a `<label>`, groups of choices are radio groups.
- Colour is never the only signal: put the seat numbers beside every colour. A party with no colour in the data is drawn in `#8e8ca8`.
- No sideways scroll at 320, 360, 375, 768, 854, 1024, 1280 and 1920 px.
- Every tie-break is a fixed rule that ignores input order (for example more votes first, then `id` ascending). Parties are ordered by seats, descending, then by `shortName` with `localeCompare(…, "ro")`.
- A date outside the data, an empty list or a sum over 100% must not crash or show a made-up zero: clamp it, or say plainly that there is no data.
- Tests touch no network and no database. In tests, build file paths with `import.meta.dirname`, not `new URL(…, import.meta.url)`.

## Neutrality rules

These are copied word for word from the design of the games (the "Anti-goals" of the Jocuri section). A change that breaks one is a failure even if it works.

**Anti-goals: what makes it a failure even if it works**

- **Any party looks favoured or mocked.** This is the owner's line. In practice:
  - every party is treated the same: the site's own party colours (`parties.color` / group colours, as on the hemicycle), ordered by seats then alphabetically, never by anyone's preference;
  - humour, including the noir tone, targets the player or the situation ("the budget is tighter than you thought"), never a party or a real person;
  - games compute, they do not grade: no "good coalition / bad coalition", no "right answer" about policy; a quiz asks only for facts (the outcome of a vote, an amount), never "which party voted X";
  - no free text that ends up in a shared image (see Coaliția, mode 2), so the site's look cannot carry someone's slogan.

Two more rules follow from them. There are no rankings or best/worst lists of individuals. And what a game shows comes with its source.

A shared test, `src/grading.test.ts`, loads `src/games/<slug>/text.ts` of every game folder and checks every `{ ro, en }` pair it exports, in both languages, plus the titles and blurbs in the registry. Nothing there may grade a coalition, a party or the player: words such as "good", "bad", "win", "fail", "score" and "stars" (and their Romanian forms) fail the test. So a game's `text.ts` must exist and export its copy as an object whose values are `{ ro, en }` pairs, and every visible string must live there, because a string written anywhere else is not checked. The word list catches only the obvious cases; the rules above apply to everything else, and reviewers read the copy against them. If you add a game with a quiz, it asks only for facts (the outcome of a vote, an amount).

## Language and diacritics

- Every visible string exists in Romanian (`ro`) and English (`en`).
- Romanian uses the comma below, **ș ț Ș Ț**, never the cedilla (the code points U+015F, U+0163, U+015E and U+0162). The test `src/copy.test.ts` checks every source file, the READMEs of the games, `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `data/SOURCES.md`, the samples in `data/` and the files in `playground/`, and fails on a cedilla.
- A test that has to name the cedilla letters writes them as escapes (a backslash, `u`, then the four digits of the code point), so the test does not contain what it forbids.

## Changelog

`CHANGELOG.md` follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html). Every change a user of the package could notice goes in the same pull request, under `## [Unreleased]`, in a `### Added`, `### Changed`, `### Fixed` or `### Removed` list. A new game is an `Added` line. Do not edit a released version's section and do not pick the version number: a maintainer moves `[Unreleased]` to a dated version when releasing.

## Licence

By contributing you agree that your code is released under the MIT licence of this repository (`LICENSE`). The files in `data/` keep the terms of their sources, written in `data/SOURCES.md`.
