# jocuri-cumvoteaza

[Română](#română) · [English](#english)

## Română

Mini-jocuri despre politica României, făcute pentru [cumvoteaza.ncmihai.dev](https://cumvoteaza.ncmihai.dev): date publice, mici, neutre și ușor de dat mai departe. Fiecare joc durează 1–3 minute și se termină trimițând înapoi la datele reale.

Pachetul conține componente React și un stil comun („carton de joc de societate”, clase `jc-`). Depozitul are în plus mostrele de date cu care sunt încercate jocurile (în `data/`, nu în pachetul publicat) și un loc de probă local. Jocurile calculează, nu dau note: niciun partid nu apare favorizat sau luat în râs, nu există scor, stele sau „răspuns corect” la o politică. Regulile sunt în [CONTRIBUTING.md](CONTRIBUTING.md).

### Ce e în 0.2.0

- **Coaliția**, cu două moduri:
  - **Istoric**: alegi o legislatură și o zi, pui partidele în coaliție după mandatele reale, vezi dacă strâng majoritatea la învestire (ședința comună), împarți ministerele și apoi vezi ce s-a întâmplat în realitate.
  - **Simulare**: pornești de la alegerile din 2012–2024, muți procentele listelor, vezi mandatele recalculate (aproximare, cu metoda D'Hondt) și dai fiecărei liste un rol (coaliție, sprijin, opoziție), cu export JPG.
- **Milionarul politic**: zece trepte de întrebări pe fapte publice (președinți, guverne, alegeri, moțiuni de cenzură, istoria partidelor și bugete de ministere), cu două praguri de siguranță (treapta 3 și treapta 7), trei ajutoare pe partidă (`50:50`, indiciu din arhive, schimbă întrebarea) și trimitere la sursă după fiecare răspuns.

### Încercare locală

```sh
npm install
npm run playground
```

`npm run playground` pornește un server Vite (de obicei pe `http://localhost:5173`) care rulează jocurile pe mostrele din `data/`, cu comutator RO/EN. Mostrele sunt puține: două legislaturi (2020–2024 și 2024–2028, câte o zi fiecare), alegerile din 2024 și setul public pentru Milionarul politic. Locul de probă este doar pentru dezvoltare: nu face parte din pachet.

Alte comenzi: `npm test`, `npm run typecheck`, `npm run build` (scrie `dist/`).

### Instalare

```sh
npm install github:ncmihai/jocuri_cumvoteaza#v0.2.0
```

Scriptul `prepare` construiește `dist/` la instalare, deci nu instala cu `--ignore-scripts`. Componentele folosesc starea React: afișează-le dintr-o componentă client (`"use client"`). `GAMES` și tipurile se pot importa oriunde.

### Cum îl folosește site-ul

Site-ul cumvoteaza fixează o versiune a pachetului și îi dă datele din propriile încărcătoare (aceleași fișiere ca mostrele, în format `CoalitionHistoryData`, `CoalitionSimData` și `MilionarData`). Pachetul nu cere nimic de la rețea sau din baza de date.

```tsx
import { Coalitie, Milionar } from "jocuri-cumvoteaza";
import "jocuri-cumvoteaza/styles.css";

<Coalitie
  mode={mode} // "istoric" | "simulare"
  history={history} // CoalitionHistoryData
  sim={sim} // CoalitionSimData
  locale="ro" // "ro" | "en"
  today="2026-12-16" // ziua de azi, dată de pagină
  onPick={(legislatureId, date) => {}}
  onPickElection={(electionId) => {}}
  onMode={(mode) => {}}
/>;

<Milionar
  data={milionarData} // MilionarData
  locale="ro" // "ro" | "en"
  seed={initialSeed} // opțional; trimis de server pentru SSR fără diferențe la hidratare
/>;
```

Pagina decide ce se întâmplă la `onPick`, `onPickElection` și `onMode` (un link, un parametru în adresă); componentele doar cer schimbarea. Registrul `GAMES` listează jocurile cu titlu, descriere și durată în ambele limbi.

### Date

Folderul [`data/`](data/) din depozit are mostre mici și reale (nu intră în pachetul publicat), cu sursele în [`data/SOURCES.md`](data/SOURCES.md). Mostre mici; setul complet e pe cumvoteaza.ncmihai.dev.

### Contribuții și licență

Vrei să adaugi un joc sau să corectezi unul? Citește [CONTRIBUTING.md](CONTRIBUTING.md). Schimbările se notează în [CHANGELOG.md](CHANGELOG.md).

Codul este sub licență MIT ([LICENSE](LICENSE)). Fișierele din `data/` păstrează condițiile surselor lor, scrise în `data/SOURCES.md`.

## English

Mini-games about Romanian politics, made for [cumvoteaza.ncmihai.dev](https://cumvoteaza.ncmihai.dev): small, neutral, shareable games on public data. Each game takes 1–3 minutes and ends by pointing back to the real data.

The package holds React components and a shared look (a "cardboard board game", `jc-` classes). The repository also holds the sample data the games are tried on (in `data/`, not in the published package) and a local playground. The games compute, they do not grade: no party looks favoured or mocked, and there is no score, no stars and no "right answer" about policy. The rules are in [CONTRIBUTING.md](CONTRIBUTING.md).

### What is in 0.2.0

- **The coalition** (Coaliția), in two modes:
  - **History** (Istoric): pick a legislature and a day, put parties into a coalition by their real seats, see whether it reaches a majority at the investiture (the joint sitting), share out the ministries, then see what really happened.
  - **Simulation** (Simulare): start from the elections of 2012–2024, move the lists' shares, see the seats recalculated (an approximation, with the D'Hondt method) and give each list a role (coalition, support, opposition); you can save a JPG.
- **Political Millionaire** (Milionarul politic): ten rungs of questions on public records (presidents, governments, elections, censure motions, party history and sectoral ministry budgets), with two safety nets (rung 3 and rung 7), three single-use lifelines (`50:50`, archive clue, swap question), and a source link after every answer.

### Try it locally

```sh
npm install
npm run playground
```

`npm run playground` starts a Vite server (usually at `http://localhost:5173`) that runs the games on the samples in `data/`, with an RO/EN switch. The samples are few: two legislatures (2020–2024 and 2024–2028, one day each), the 2024 election, and the public dataset for Political Millionaire. The playground is for development only: it is not part of the package.

Other commands: `npm test`, `npm run typecheck`, `npm run build` (writes `dist/`).

### Install

```sh
npm install github:ncmihai/jocuri_cumvoteaza#v0.2.0
```

The `prepare` script builds `dist/` on install, so do not install with `--ignore-scripts`. The components use React state: render them from a client component (`"use client"`). `GAMES` and the types can be imported anywhere.

### How the site uses it

The cumvoteaza site pins one version of the package and feeds it data from its own loaders (the same shape as the samples: `CoalitionHistoryData`, `CoalitionSimData`, and `MilionarData`). The package asks nothing of the network or a database.

```tsx
import { Coalitie, Milionar } from "jocuri-cumvoteaza";
import "jocuri-cumvoteaza/styles.css";

<Coalitie
  mode={mode} // "istoric" | "simulare"
  history={history} // CoalitionHistoryData
  sim={sim} // CoalitionSimData
  locale="en" // "ro" | "en"
  today="2026-12-16" // today's date, given by the page
  onPick={(legislatureId, date) => {}}
  onPickElection={(electionId) => {}}
  onMode={(mode) => {}}
/>;

<Milionar
  data={milionarData} // MilionarData
  locale="en" // "ro" | "en"
  seed={initialSeed} // optional; pass from the server for hydration-safe SSR
/>;
```

The page decides what `onPick`, `onPickElection` and `onMode` do (a link, a query parameter); the components only ask for the change. The `GAMES` registry lists the games with a title, a blurb and a duration in both languages.

### Data

The [`data/`](data/) folder in the repository holds small, real samples (they are not in the published package), with their sources in [`data/SOURCES.md`](data/SOURCES.md). Mostre mici; setul complet e pe cumvoteaza.ncmihai.dev (small samples; the full set is on cumvoteaza.ncmihai.dev).

### Contributing and licence

Want to add a game or fix one? Read [CONTRIBUTING.md](CONTRIBUTING.md). Changes are recorded in [CHANGELOG.md](CHANGELOG.md).

The code is under the MIT licence ([LICENSE](LICENSE)). The files in `data/` keep the terms of their sources, written in `data/SOURCES.md`.
