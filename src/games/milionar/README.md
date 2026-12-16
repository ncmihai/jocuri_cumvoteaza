# Milionarul politic (Political Millionaire)

A 10-rung trivia game on public Romanian political records from 1990 onward, with two safety nets (rung 3 at 5.000 lei and rung 7 at 100.000 lei), the option to stop after any cleared rung, and three lifelines (`50:50`, archive clue, swap question).

## What it shows

Players climb ten rungs stratified across three difficulty tiers (rungs 1–3 easy, 4–7 medium, 8–10 hard). Every question ends with the verified archive fact and a direct link to the source page on `cumvoteaza.ncmihai.dev`.

## Data contract (`MilionarData`)

The component never reads a database or the network. The site passes compact public facts exported from existing tables:

- `presidents`: presidential and acting-president decree spans (`presidential_decrees`).
- `governments`: cabinets, prime ministers, acting flag, dates, and governing parties (`governments`, `government_party_alignments`).
- `motions`: adopted censure motions (`parliamentary_motions`).
- `presidentialElections` & `parliamentaryElections`: round-2 presidential outcomes (annulled rounds excluded) and parliamentary top lists (`elections`, `election_list_results`).
- `partyEvents`: party renames, mergers, absorptions, and splits (`political_formation_events`).
- `budgetYears`: top sectoral ministries by allocated credits, excluding ordonator code `65` (*Acțiuni generale*) (`state_budget_years`, `state_budget_lines`).
- `extraQuestions` *(optional)*: pre-validated questions merged into the generated pool.

## Neutrality & ambiguity guardrails

- Every question asks for verifiable institutional or historical facts — never policy opinions or how a party voted on a bill.
- Years or months with a handover or an interim overlap are skipped from unambiguous holder questions; consecutive non-acting cabinets of the same prime minister are merged before tenure-length comparisons; narrow margins (< 1% in parliamentary elections, < 10% in ministry budgets) are skipped.
- Every question requires four distinct choices after accent and case folding, and no archive clue may contain the normalized answer string.
- Copy lives in `text.ts` in both Romanian (comma-below `ș ț Ș Ț`) and English, verified by `src/grading.test.ts` and `src/copy.test.ts`.
