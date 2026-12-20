# Round 348: GloNAF shown (the second wave, L2)

20 December 2026. The data hand-off's second wave, L2, as the waves plan of 19 December gives it: round 297's GloNAF
card shown, on round 313's area names. Its rows name Kew's areas as the site's region pages head them, and a test holds
each name to its page's heading letter for letter (r297a 6), so the card waited for 313. The branch stands on round 313
(6d833a88, on main 8171b33d), and was rebased onto main 635e776e (rounds 345, 313 and 308) before the push.

## What a reader sees

- A species page GloNAF takes gains its rows in "Where it grows wild": "Naturalised" on 10,783 pages, and "Reported as
  invasive" on 3,730 of them, in the form the reviewer's replies 11, 12 and 18 set. Ten areas or fewer are named, Kew's
  first and then GloNAF's own regions after "and in GloNAF's own regions:"; more than ten are counted by Kew's
  continents, the largest first ("83 areas: Northern America 62, Asia-Temperate 11, ..."), on 2,756 of the naturalised
  rows. Counted on the trial read below.
- "Lists asked for this page" gains the line "Naturalised range · GloNAF 2.02" on every page.
- /about/data gains GloNAF's row, its note and its two fixed tables (29 countries GloNAF lists as a whole, 16 regions
  of GloNAF's own), from the card's own file (round 333's rule).
- The footer's count reads 31.
- On a phone, a fixed table's caption on /about/data runs the table's width: it stayed a table caption in the stacked
  layout, and GloNAF's second table's long title stood one word a line (`caption { display: block; }` in the phone
  rule; every open fixed table's caption, no words changed).
- /about/how's brief names GloNAF among the lists' sources ("... Rosbakh et al. 2023, Flora e Funga do Brasil, GloNAF
  and EIVE."), and its table gains GloNAF's row.

## The five regions with a comma (the DATA-1 session's open flag of 18 December)

A short row parts its names by commas, so GloNAF's "Okhota, Russia" would read as two places, Okhota and Russia. Five
of GloNAF's own regions hold a comma; each now has the name a row says (the fixed table's fourth part, as "Virgin
Islands" and "French Subantarctic Islands" had):

| GloNAF's words (the table on /about/data) | On a row | Rows that name it |
|---|---|---:|
| Anyui, Russia | Anyui (Russia) | 0 |
| Anadyr-Penzhina, Russia | Anadyr-Penzhina (Russia) | 1 |
| Koryakia, Russia | Koryakia (Russia) | 1 |
| Okhota, Russia | Okhota (Russia) | 6 |
| Russian Far East, temperate part, Russia | Russian Far East (temperate part) | 221 |

The note on /about/data says so in one clause ("and five of Russia's without a comma ("Okhota (Russia)", "Russian Far
East (temperate part)")"). Round 313 settled the one area of Kew's that held a comma ("Gambia,  The", now "Gambia"):
no area's name, no country's and no row's name now holds one. r297a 6 holds the five and that no name a short row
draws holds a comma.

## What changed

- `src/lib/dossier/list-cards.ts`: GloNAF `shown: true`; the header comment; the note's clause on the five.
- `src/lib/dossier/list-terms.ts`: the five regions' row names, and why.
- `src/lib/dossier/lists.ts`: `LIST_BUDGET.page` 6,000 B (below; 4,140 B in the round's first commit).
- `src/lib/ui/source-count.json`: n 31, written by `npx tsx scripts/source-count.ts`.
- `src/routes/about/sources.ts`, `src/routes/about/how/+page.svelte`: GloNAF's name, its row and its licence.
- `src/routes/about/data/+page.svelte`: the caption's line in the phone rule.
- Tests: r291a 2, r297a 1, r297d 4 and r333a 1 hold eleven cards shown and the count of 31; r297a 6 the five names;
  r87p GloNAF's row on /about/data and /about/how; r346a 1 and r297b 12 the page's ceiling.
- /changes gains no entry, as rounds 323 to 326 and 346 gained none for their cards.

## The page's ceiling: 6,000 B (the reviewer's reply 60, D161)

The build refused the first trial read: with GloNAF's two rows, 13 pages pass 3,600 B. GloNAF's own rows are light
(the heaviest naturalised row 421 B, on Senecio dubitabilis; the heaviest invasive row 431 B, on Lepidium
densiflorum; none near reply 11's 600 B), but they fall on the pages that already draw the most rows: plants native in
both the United States and Europe, and naturalised widely.

| Page | With GloNAF, B | Without, B |
|---|---:|---:|
| Bolboschoenus maritimus | 4,079 | 3,540 |
| Cyperus esculentus | 3,980 | 3,266 |
| Lemna gibba | 3,956 | 3,461 |
| Heteropogon contortus | 3,938 | 3,338 |
| Juncus acutus | 3,765 | 3,208 |
| Drosera intermedia | 3,757 | 3,331 |
| Prunella vulgaris | 3,658 | 2,913 |
| Adiantum capillus-veneris | 3,650 | 3,102 |
| Zannichellia palustris | 3,648 | 3,147 |
| Najas marina | 3,627 | 3,143 |
| Phyla nodiflora | 3,627 | 2,940 |
| Potamogeton nodosus | 3,626 | 3,356 |
| Isolepis cernua | 3,603 | 3,289 |

79 pages pass 3,000 B (24 without GloNAF). Until now every ceiling here was set the same way: the heaviest plus a
margin, no words cut (reply 56: 3,450 B; D154: 3,600 B). The round's first commit set 4,140 B by that rule.

The reviewer's reply 60 (D161) changes the rule for the page's rows: a ceiling that rises with the heaviest page each
time a list is added stops nothing. The page's ceiling is set once at **6,000 B**, as headroom for the lists still
planned: a guard against a runaway list, not a measure of the heaviest page. When the planned lists are all in, it is
sized against them once. The guards that matter stand beside it: each row's own ceiling, which keeps the
heaviest-plus-margin rule (600 B, the Brazil row 900 B, the rock rows their builder's), and the species page's first
download (296,960 B; with GloNAF 270,057 B, of which the rows' 4 KB is under 2%). No row is left off a page for its
size: the invasive row stays on every page. The build still refuses a read with a page over 6,000 B (r346a 1, r297b
12).

## The trial read

```
node --import tsx scripts/list-build.ts <bulk> <corpus\s\v3> <out> --ground bulk\data1-counts\ground\ground-tally-2026-12-17.jsonl
```

The trial read 2026-12-20-81336b89, in bulk\data1-counts\r348-trial, was built for the counts and the pictures and is
not for upload. The read to upload is built from main once rounds 313 and 348 are in and the corpus run of 313's fill
has run, after the reviewer reads the pictures; the upload is the coordinator's step.

| Card | Taken | No entry | Not matched | Not shown | Not asked |
|---|---:|---:|---:|---:|---:|
| GloNAF | 10,783 | 62,114 | 470 | 0 | 5 |

- The other ten cards' counts are round 346's read's (2026-12-19-d783fcc3) exactly.
- GloNAF: 349,271 rows, 54,673 names; 907 of the 1,000 most grown pages are taken.
- The read holds 257 files and 21,172,100 B of shards (d783fcc3's: 19,927,192 B), the largest 107,530 B.
- No row is over its ceiling, and no page over 6,000 B: the heaviest is 4,079 B (scripts/dev/r297-lines.ts, which exits 0).

## The first downloads

A site build of the round, weighed by scripts/check-bundle.mjs at the wire's compression, beside round 313's (whose
record gives main 8171b33d's):

| Page | Round 313 | Round 348 | Ceiling |
|---|---:|---:|---:|
| `src/routes/species/[slug]/+page.svelte` | 270,008 B | 270,057 B | 296,960 B |
| `src/routes/about/how/+page.svelte` | 218,728 B | 218,898 B | 225,280 B |
| `src/routes/about/data/+page.svelte` | 162,321 B | 162,391 B | 200 kB, every reader page's |
| `src/routes/+page.svelte` (the front page) | 197,700 B | 197,766 B | 200 kB, every reader page's |

The rows are the server's markup and add no script to the species page; /about/how gains its row (6,382 B under its
ceiling).

## Offline install

This round adds no file to the offline install: the card is data, read by the page's server.

## The checks before the push

On the PC under its lease, at the gate's workers (PW_WORKERS=2, PW_WEBKIT_WORKERS=1), on round 313 (6d833a88) with the
round's changes, 20 December 2026. No pass in any run was on a retry.

- The house-rule tests: 35 of 35. svelte-check: 0 errors.
- The whole unit suite: 924 files passed, 1 skipped; 10,392 tests passed, 12 skipped.
- Round 346's spec set but r198b (unchanged here): BUDGET_SPECS; the list specs r291c, r297c, r297s, r305b;
  r69p-disclosure; r155a, r87p-pages, r67p-pages, r63v-visitor; the about specs r84a, r85a, r196b; the footer and first
  screen specs r87l-look, r87s2u-review, r136b-page-length, r271b-front-page, r316a-sheet-held. 25 files.
  - Chromium and phone: 288 passed, 1 skipped.
  - WebKit and phone-WebKit: 266 passed, 3 skipped.
  - Firefox: not run. No spec changed; the caption's line is in /about/data's phone rule, which no spec resizes into.
    GitHub's gate runs every engine.
- The species-page specs read the fixture's cards (fixtures/lists.json), not the cards' `shown`, so the round changes
  nothing they draw.
- The pictures (the reviewer's file): a local server on the round's code with the trial read; read by the session.
- After the rebase onto 635e776e (round 308 also changed /about/data and /about/how): the house-rule tests and the
  about and list specs again, then the pre-push hook (svelte-check and the whole unit suite). The house rules with the
  round's unit files (r297, r291a, r333a, r346a, r87p, r308c): 47 files, 526 tests passed. Chromium and phone, r87p-pages,
  r85a, r84a, r196b, r67p-pages, r291c, r297c, r297s, r155a and r176b: 93 passed, no retry.
