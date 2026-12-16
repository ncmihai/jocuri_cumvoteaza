# Sursele mostrelor / Where the samples come from

Mostre mici; setul complet e pe cumvoteaza.ncmihai.dev.

Small samples; the full set is on cumvoteaza.ncmihai.dev. This folder is not a copy of the dataset: it holds small files, each easy to read, so the games can be tried and tested.

## Cum au fost făcute / How they were made

**RO.** Cele trei fișiere sunt scoase pe 24 noiembrie 2026 (2026-11-24) din baza de date a site-ului cumvoteaza, doar prin citire, cu încărcătoarele pe care le folosesc și paginile site-ului. Conținutul nu este modificat: ce testează acest depozit este ce primește jocul de la pagină. Fiecare fișier are în câmpul `sources` sursele lui, cu legături.

**EN.** The three files were exported on 24 November 2026 (2026-11-24) from the cumvoteaza site's database, read-only, with the same loaders the site's pages use. The content is not changed: what this repository is tested on is what the game gets from the page. Each file lists its own sources, with links, in its `sources` field.

## Condiții de reutilizare / Terms of reuse

**RO.** Condițiile sunt cele pe care pagina de metodologie a site-ului le spune azi ([Sursele](https://cumvoteaza.ncmihai.dev/ro/methodology#surse) și [Reutilizare și corecturi](https://cumvoteaza.ncmihai.dev/ro/methodology#reutilizare)):

- faptele în sine sunt înregistrări oficiale publice; munca de a le strânge, verifica și lega între ele este a proiectului cumvoteaza;
- datele deschise ale Autorității Electorale Permanente sunt luate de pe data.gov.ro, iar licența fiecărui set (OGL-ROU-1.0 sau CC BY 4.0) este cea scrisă pe pagina lui; fișierele din 2024 vin de pe prezenta.roaep.ro, descărcate de un om, iar pagina de metodologie numește sursa, fără să spună ce licență li se aplică;
- site-ul va oferi datele printr-un API, sub condiții de utilizare: menționarea sursei, limite de cereri și fără republicarea integrală a bazei de date ca oglindă fără acord.

Aceste rânduri nu sunt un aviz juridic. Când refolosești o mostră, numește sursele din lista `sources` a fișierului.

**EN.** The terms are the ones the site's methodology page states today ([Sources](https://cumvoteaza.ncmihai.dev/en/methodology#surse) and [Reuse and corrections](https://cumvoteaza.ncmihai.dev/en/methodology#reutilizare)):

- the facts themselves are official public records; the work of collecting, checking and linking them is the cumvoteaza project's;
- the Permanent Electoral Authority's open data is taken from data.gov.ro, and each dataset's licence (OGL-ROU-1.0 or CC BY 4.0) is the one written on its page; the 2024 files come from prezenta.roaep.ro, downloaded by a person, and the methodology page names the source without saying which licence applies to them;
- the site will offer the data through an API, under terms of use: credit the source, request limits, and no re-publishing of the whole database as a mirror without agreement.

These lines are not legal advice. When you reuse a sample, credit the sources in the file's `sources` list.

## Fișierele / The files

### `coalitie-istoric-2020-2024.json`

- **Ce conține / What it holds:** legislatura 2020–2024, în ziua de 15 iunie 2022 (2022-06-15): mandatele pe partide și grupuri (330 de deputați și 135 de senatori), cele 17 ministere în funcție în acea zi, guvernele care se suprapun cu legislatura și lista legislaturilor. / The 2020–2024 legislature on 15 June 2022: seats by party and group (330 deputies and 135 senators), the 17 ministries in office that day, the governments that overlap the legislature, and the list of legislatures.
- **Origine / Origin:** mandatele și grupurile din paginile oficiale ale Camerei Deputaților ([cdep.ro](https://www.cdep.ro)) și ale Senatului ([senat.ro](https://www.senat.ro)), strânse și legate de cumvoteaza ([compoziția Parlamentului](https://cumvoteaza.ncmihai.dev/ro/compozitii)); ministerele din decretele Președintelui și din hotărârile Parlamentului de acordare a încrederii, de pe [legislatie.just.ro](https://legislatie.just.ro), citite de cumvoteaza; guvernele din [evidența cumvoteaza](https://cumvoteaza.ncmihai.dev/ro/governments). / Seats and groups from the official pages of the Chamber of Deputies and the Senate, collected and linked by cumvoteaza; ministries from the President's decrees and Parliament's decisions granting confidence, on legislatie.just.ro, read by cumvoteaza; governments from cumvoteaza's own record.
- **Condiții / Terms:** cele de mai sus pentru înregistrările oficiale publice și munca cumvoteaza. / Those above for official public records and the cumvoteaza project's work.
- **Exportat / Exported:** 2026-11-24.

### `coalitie-istoric-2024-2028.json`

- **Ce conține / What it holds:** legislatura 2024–2028, în ziua de 1 iulie 2025 (2025-07-01): mandatele pe partide și grupuri (330 de deputați și 134 de senatori), cele 16 ministere în funcție în acea zi, guvernele care se suprapun cu legislatura, cu votul de învestitură acolo unde există, și lista legislaturilor. / The 2024–2028 legislature on 1 July 2025: seats by party and group (330 deputies and 134 senators), the 16 ministries in office that day, the governments that overlap the legislature with the investiture vote where there is one, and the list of legislatures.
- **Origine / Origin:** ca la fișierul 2020–2024; în plus, votul de învestitură vine din hotărârile Parlamentului ([legislatie.just.ro](https://legislatie.just.ro)) și din stenogramele ședințelor comune ([senat.ro](https://www.senat.ro)), listate în câmpul `sources`. / As for the 2020–2024 file; in addition, the investiture votes come from Parliament's decisions (legislatie.just.ro) and the stenograms of the joint sittings (senat.ro), listed in the `sources` field.
- **Condiții / Terms:** ca mai sus. / As above.
- **Exportat / Exported:** 2026-11-24.

### `coalitie-simulare-parl-2024.json`

- **Ce conține / What it holds:** alegerile parlamentare din 1 decembrie 2024 (`parl-2024`): procentul fiecărei liste de 1% sau mai mult, restul însumat în intrarea `other`, mandatele reale, cele 19 mandate ale minorităților naționale și lista alegerilor parlamentare disponibile ca bază (2012, 2016, 2020, 2024). / The parliamentary election of 1 December 2024 (`parl-2024`): each list's share at 1% or more, the rest summed into the `other` entry, the real seats, the 19 seats of the national minorities, and the list of parliamentary elections available as a base (2012, 2016, 2020, 2024).
- **Origine / Origin:** voturile listelor din datele publice ale Autorității Electorale Permanente ([prezenta.roaep.ro](https://prezenta.roaep.ro/parlamentare01122024/)); mandatele din 2024 sunt numărate din listele aleșilor din procesele-verbale ale Biroului Electoral Central, publicate pe [legislatie.just.ro](https://legislatie.just.ro), cum spune pagina de metodologie. / List votes from the Permanent Electoral Authority's public data (prezenta.roaep.ro); the 2024 seats are counted from the lists of those elected in the Central Electoral Bureau's minutes, published on legislatie.just.ro, as the methodology page says.
- **Condiții / Terms:** fișierele din 2024 vin de pe prezenta.roaep.ro; vezi mai sus ce spune pagina de metodologie despre ele. / The 2024 files come from prezenta.roaep.ro; see above what the methodology page says about them.
- **Exportat / Exported:** 2026-11-24.

### `milionar-sample.json`

- **Ce conține / What it holds:** fapte publice compacte pentru **Milionarul politic** (38,3 kB): perioadele decretelor prezidențiale (11 intervale, inclusiv interimatele), guvernele României și partidele lor (36 de cabinete), rezultatele turului 2 al alegerilor prezidențiale (2009, 2014, 2019, 2025, fără scrutinul anulat din 2024), primele liste la parlamentare (2012, 2016, 2020, 2024), evenimente de redenumire/fuziune/absorbție/scindare a partidelor (16 repere) și top 6 ministere de resort după bugetul alocat (2014–2025, fără codul 65 „Acțiuni generale”). / Compact public facts for **Political Millionaire** (38.3 kB): presidential decree spans (11 runs, including acting terms), governments and governing parties (36 cabinets), presidential runoff results (2009, 2014, 2019, 2025, excluding the annulled 2024 round), top parliamentary lists (2012–2024), party lineage events (16 entries), and top 6 sectoral ministries by allocated budget (2014–2025, excluding code 65 “General actions”).
- **Origine / Origin:** decretele Președintelui României ([legislatie.just.ro](https://legislatie.just.ro)), evidența guvernelor și a formațiunilor politice pe [cumvoteaza.ncmihai.dev](https://cumvoteaza.ncmihai.dev/ro/governments), rezultatele electorale ale AEP ([data.gov.ro](https://data.gov.ro) / [prezenta.roaep.ro](https://prezenta.roaep.ro)) și bugetul de stat al Ministerului Finanțelor de pe [data.gov.ro](https://data.gov.ro) (CC BY 4.0). / Presidential decrees (legislatie.just.ro), cumvoteaza's government and party records, AEP election datasets (data.gov.ro / prezenta.roaep.ro), and Ministry of Finance state budget datasets on data.gov.ro (CC BY 4.0).
- **Condiții / Terms:** cele de mai sus pentru înregistrările oficiale publice, datele deschise AEP / Ministerul Finanțelor (CC BY 4.0 / OGL-ROU-1.0) și munca cumvoteaza. / Those above for official public records, AEP / Ministry of Finance open datasets (CC BY 4.0 / OGL-ROU-1.0), and cumvoteaza's work.
- **Exportat / Exported:** 2026-12-16.

## Limite cunoscute / Known limits

- **RO.** Numele partidelor, ale guvernelor și etichetele surselor sunt într-o singură limbă (română), așa cum le păstrează site-ul; jocul își pune singur în ambele limbi etichetele pentru neafiliați, minorități și restul listelor („Neafiliați”, „Minorități”, „Altele”). Numele ministerelor au aceeași formă în `ro` și `en`, pentru că site-ul nu are nume englezești.
- **EN.** Party names, government names and the source labels are in one language (Romanian), as the site keeps them; the game gives its own labels, in both languages, to the unaffiliated, the minorities and the rest of the lists ("Unaffiliated", "Minorities", "Other lists"). Ministry names have the same form in `ro` and `en`, because the site holds no English names.
- **RO.** Fiecare mostră are o singură zi, iar `allianceMembers` este 1 la toate listele: baza de date nu are alianțele ca date.
- **EN.** Each sample holds one day, and `allianceMembers` is 1 for every list: the database does not model alliances.
