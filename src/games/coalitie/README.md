# Coaliția (the coalition)

Slug `coalitie`, style `board`, about 3 minutes. The player builds a coalition and sees whether it reaches a majority at the investiture of a government. The game computes; it never grades a coalition, a party or the player.

## Two modes

- **Istoric** (`CoalitieIstoric`): pick a legislature and a day, put parties and groups into the coalition by their real seats, read the vote count against the majority of the joint sitting, share out the ministries (by hand or with the D'Hondt method over the coalition's seats), pick the party the prime minister comes from, then see which governments really held office that day. When the data has no list of ministries for the day, the cabinet step says so in one line and the prime-minister pick still works.
- **Simulare** (`CoalitieSimulare`): start from a real election's shares, move the shares with sliders (or type seats), change the number of parties in an alliance (it sets the electoral threshold), give each list a role (coalition, support, opposition) and see the outcome. Seats are recalculated from the shares with the D'Hondt method, separately for each chamber; the screen labels this as an approximation. The result can be saved as a JPG.

`Coalitie` puts the two behind a tab switch. The page owns which mode is open; both modes stay mounted, the hidden one out of sight, so nothing the player did is lost on a switch.

## Data

The contract is in `types.ts`: `CoalitionHistoryData` for Istoric and `CoalitionSimData` for Simulare. The files in `data/` (`coalitie-istoric-2020-2024.json`, `coalitie-istoric-2024-2028.json`, `coalitie-simulare-parl-2024.json`) are real samples of exactly this shape; their origin is in `data/SOURCES.md`. A fictional fixture for tests is in `__fixtures__/`.

The data holds Romanian names for parties, governments and source labels. The entries that stand for no party of their own get their label from `text.ts` in the page's language, by id or kind: the unaffiliated (`kind: "unaffiliated"`), the minorities (`kind: "minorities"` in Istoric, the fixed block in Simulare) and the rest of the lists (id `other`).

## How it computes

- **Majority of the joint sitting:** `floor(total / 2) + 1`, where the total is the seats occupied in both chambers on that day. Each chamber's own majority is shown beside it.
- **Outcome:** `majority` when the coalition alone reaches it; `minority-supported` when it reaches it only with the support parties (Simulare); otherwise `fails`. A coalition of zero seats always fails.
- **D'Hondt:** a quotient tie goes to the higher original weight, then to the lower `id`; the parties are walked in that fixed order, so the result never depends on the order they arrive in. A tolerance of 1e-9 keeps float noise from deciding a tie.
- **Electoral threshold** (Simulare): 5% for a single party, 8, 9 and 10% for alliances of two, three and four or more parties. A list under its threshold gets no seats; the `other` entry never gets any.
- **Minorities** (Simulare): their deputy seats are fixed and are not shared by the lists; they only choose a role.
- **Typed seats** (Simulare): once the seats are recalculated, a list with typed seats keeps them in that chamber (never past the chamber's pool) and its share no longer counts there; D'Hondt shares only the seats left among the other lists.
- **The Senate** (Simulare): a list's share is its share of the deputies' list. The Senate is recalculated from the same shares, not from the Senate votes.
- **Governments in the reveal** (Istoric): a government is in office from its first day up to, but not including, its end day, so on a handover day only the new one shows. The last day the player can pick is the earlier of the legislature's end and `today`.
- **Technocratic** (Istoric): the reveal says "technocratic" only when no party governed. When parties governed under a prime minister with no party card, it says only that the prime minister was not a party member.
- **Order:** seats descending, then `shortName` with `localeCompare(…, "ro")`, then `id`. A party with no colour is drawn in `#8e8ca8`.

## The JPG

1200 x 630, in the board look. It holds the hemicycle with the coalition and its support, the result lines and a fixed footer. Only names from the data, copy from `text.ts` and at most three generic names ("Partid nou A", "Partid nou B", "Partid nou C") reach it: no text the player typed.

## Files

| File | What it holds |
| --- | --- |
| `Coalitie.tsx` | the tab switch between the two modes |
| `CoalitieIstoric.tsx`, `CoalitieSimulare.tsx` | the two modes |
| `simulare-state.ts` | the state of Simulare (shares, roles, typed seats) as pure functions |
| `logic.ts` | majority, D'Hondt, thresholds, ministries, sorting |
| `text.ts` | every visible string, `ro` and `en` |
| `types.ts` | the data contract |
| `__fixtures__/` | fictional data for tests |
