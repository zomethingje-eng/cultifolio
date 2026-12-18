# Round 323: the ultramafic map's card, shown

18 December 2026. O17, the owner's D108: the first of the four mapped-ground cards (rounds 323 to 326) to be shown.
Read by the reviewer in reply 38 (the three "no entry" lines, wording A) and reply 39, part 3 (the lines, the row on
*Chamaecyparis lawsoniana*, the closed list's foot and the About lines: "may board after its strict pass").

The branch stands on main 83146ecf (the train of 18 December, which carries rounds 301b and 327). Its commits are
DATA-1's three loader commits, then this round's one.

## What a reader sees

- On a species page whose records with exact coordinates lie inside the 96 regions of the Americas the map covers,
  "What it grows on" holds the card's row where the page takes an entry. The row is labelled "Mapped rock under its
  records · ultramafic map" (reply 36).
- The closed list "Lists asked for this page", at the foot of "The record", gains the card's line on every page
  the map asks. A page that takes no entry says why in one of three lines (reply 38, part 4, wording A):
  - "no entry: mapped ultramafic rock under none of its records with exact coordinates": no record on the
    map's rock. Code 51.
  - "no entry: mapped ultramafic rock under fewer than a tenth of its records": hits, but under the floor's
    tenth. This is the card's own line, with no code.
  - "no entry: mapped ultramafic rock under one of its records only": one hit that is a tenth or more of the
    records. The floor asks for two places. Code 52.
- The source is named where every source is: /about/how's opening list ("Ultramafic soils of the Americas") and its
  table ("Ultramafic soils of the Americas (Dryad)", CC0 1.0, linking the data page), /about's sources (`SOURCES`),
  and the footer. /about/data's row is the card's own, drawn from the served read.

## What changed

- `src/lib/dossier/list-cards-ux4.ts`: the ultramafic card is marked shown, with its new label.
- `src/lib/dossier/lists.ts`: `LIST_WHY` gains 51 and 52, and `NO_ENTRY` names them. The line `LIST_SECTIONS` is
  not touched.
- `src/lib/dossier/ground.ts`: `groundEntries` gives the ultramafic map's three no-entry cases.
- `scripts/ground/shards.ts`: the ground loader sets each source's `from`, the sha-256 of the tally file it was
  counted from. DATA-1's loader commits hash it into the read's name, along with the pages written (`pagesHash`).
  So a read built again with other words, other codes or another tally is never given the old read's name.
- `scripts/list-build.ts`: the report prints each coded no-entry count as "no entry", and the uncoded ones on a
  line of their own.
- `src/routes/about/sources.ts`, `src/routes/about/how/+page.svelte`, `src/routes/+layout.svelte`: the source's name.

## The read built on this tree

`npx tsx scripts/list-build.ts <bulk> <corpus\s\v3> <out> --ground bulk\data1-counts\ground\ground-tally-2026-12-17.jsonl`

| | |
|---|---|
| Read | 2026-12-18-6c89361c |
| Files | 257 (now.json, 148 B, and 256 shards) |
| Shards | 2,427,598 B; the largest 12,593 B |
| Taken | 200 |
| No entry | 15,226: 11,532 under none (51), 26 under one only (52), 3,668 under fewer than a tenth (the card's line) |
| Not shown | 145 |
| Not asked | 57,801 (20: 22,498; 24: 16,218; 25: 18,679; 26: 406) |

An earlier read of this round, fc3eadc9, had the old wording. It was built before the name took in the pages
written, and must never be uploaded. The upload is the coordinator's step, after this round is live.

## Size

- The species page's first download is 265,168 B, against its ceiling of 296,960.
- The closed list's disclosure is 505 to 612 B a page, and a row 150 to 256 B: every row is under 600 B, and every
  page's new rows are under 3 kB.

## The footer's sources line

Measured on /about in Source Sans 3, on 18 December from 11:12 to 11:13 UTC (06:12 to 06:13 Eastern). The
projection after rounds 324 to 326 was measured at 11:17 UTC (06:17 Eastern).

| Width | Before 323 | After 323 | After 326 (projected) |
|---|---|---|---|
| 320 px | 9 lines (596.5 px) | 10 (615.7) | 12 (654.0) |
| 360 px | 8 (535.7) | 8 | 10 (574.1) |
| 390 px | 7 (476.5) | 8 (495.7) | 9 (514.9) |

Round 333 (the reviewer's reply 39, part 2) replaces the list with a count of /about/data's rows.

## Offline install

This round adds no file to the offline install.

## Tests

- `tests/unit/r323a-ground-read-name.test.ts`: a tally's `from` is the file's sha-256. Two tallies give two read
  names, and one tally gives one. The name takes in the pages written.
- `tests/unit/r323b-ultramafic-no-entry.test.ts`: each of the three lines on a page of its own; the floor's
  edges; an entry taken at the floor; a page outside the map not asked; `listState` 51 and 52; the words; the
  counts through `groundLoaded`.
- The shown card in r291a, r297a, r297d, r301a and r301b; the source's name in r67p and r87p.

## Checked

All on 62f63e0b, on the PC under its lease, at the gate's workers (PW_WORKERS=2, PW_WEBKIT_WORKERS=1,
PW_FIREFOX_WORKERS=1), from one build, on 18 December 2026 from about 13:25 to 14:30 UTC (08:25 to 09:30 Eastern).
No pass in any run was on a retry.

- The round's 25 specs: BUDGET_SPECS; the list specs (r291c, r297c, r297s, r305b); r69p-disclosure; r155a,
  r87p-pages, r67p-pages, r63v-visitor; the about specs (r84a, r85a, r196b); and the footer and first-screen specs
  (r87l-look, r87s2u-review, r136b-page-length, r271b-front-page, r316a-sheet-held).
  - Chromium and phone: 276 passed, 1 skipped.
  - Firefox: 164 passed, 3 skipped.
  - WebKit and phone-WebKit: 254 passed, 3 skipped.
  - `r85u A16f` passed in phone, and `r80u offline 2` passed in WebKit and phone-WebKit.
- The other 145 specs that open a species page, in Chromium and phone: 360 passed and 3 skipped, then 588
  passed and 2 skipped.
- svelte-check: 0 errors, 6 warnings (none in this round's files).
- The house-rule tests: 32 of 32.
- The unit suite: 9,921 passed, 12 skipped, 33 failed in 12 files. Every failure is one cause, which is not this
  round's: the suite was run from git-bash, whose GNU tar cannot read a zip (`reading occurrence.txt of ... failed
  (exit 128)`, scripts/bulk-load.ts). Windows' own bsdtar can, which is why the house rule runs these tests from
  PowerShell. The push's own hook, run from PowerShell, runs svelte-check and the
  whole unit suite on this commit. That is the check; its count is given in round 333's record.
- The offline install: `offlineBuild` on this build lists 262 build files, and the species page's 20 more.
  Rounds 320 and 322 record 262 for main, so none is added.
