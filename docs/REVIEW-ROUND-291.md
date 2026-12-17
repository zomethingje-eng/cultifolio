# Round 291: the list-source loader (the data hand-off's step 1)

Ten of the data hand-off's sources have one shape: a file read whole, matched to pages by name, shown as one row with
its source. This round builds that once: a loader, a shared row drawn by the species page's server, shards joined when
a page is served (the owner's decision of 15 December 2026, D19), and /about/data's rows generated from the same
descriptions. **No source is added to a page.** No card is marked shown and no build is in the bucket, so the live site
says what it said. The loader is proved with one open source, the seed dormancy table (the hand-off's source 8), in the
worktree.

Built on round 290 (`06f1dd13`), whose count scripts gave the descriptions their first draft.

## What a list source is now

A **description** is two parts under one id:

| Part | Where | What it holds |
|---|---|---|
| The card | `src/lib/dossier/list-cards.ts` | The label, the credit and its address, the version, the licence and the day it was read at the source, the file with its bytes and SHA-256, the section its row is drawn in, its set, what /about/data says of it, and `shown` |
| The reader | `scripts/lists/descriptions.ts` | The folder under `bulk\data1`, the columns that hold the name and the fact (`columns()` for a plain table, or the source's own few lines), and how the fact is worded |

The loader (`scripts/lists/loader.ts`) does the rest, the same for every source: the checksum guard, the name rule, the
four states, the shards. A new source adds a card and a reader, and **no code to the species page**: the page's server
draws every row through `listsHtml` (`src/lib/dossier/lists.ts`) and the page's script carries none of it.

```bash
node --import tsx scripts/list-build.ts <bulk dir> <corpus dir: static/s/v3> <out dir> [--trial <id>] [--day YYYY-MM-DD]
```

It writes `<out>/s/lists/open/<read>/<00..ff>.json` and then `<out>/s/lists/open/now.json`, with a report and one
`<id>-refused.tsv` a source beside them. To serve a build, the coordinator uploads `<out>/s/lists/` to the bucket's
`s/lists/`. It refuses an out folder that holds or is inside a corpus. With no card shown it builds nothing and says so.

## The name rule

The hand-off's rule as written (its part 1, point 2), which is round 290's count's: the IPNI number where the source
carries one; otherwise the exact name with Kew's author; otherwise a synonym Kew marks homotypic that is no other
page's name (round 264's `matchName`, called as it stands). It now lives in `scripts/lists/list-lib.ts` with the
checksum guard and the table reader, and round 290's count scripts read it from there, so a count and a build match a
name by the same code.

**The looser rule is not the loader's** (the coordinator's ruling of 17 December 2026; row O18 waits for the owner). A
name of two species is taken for neither, not even for the page that holds it as its own accepted name; both pages are
"not matched". `r291a 3` holds this.

## The four states

| State | In a shard | On the page |
|---|---|---|
| Taken | the words the source states | the row |
| None | no entry (the page is in the shard) | no row, unless the card says what none reads as |
| Not matched | `0` | no row; where the card has words for none, "not matched: ..." in its own words, never the words for none (rule 2) |
| Not asked | `1` (outside what the source covers, or no Kew name), or the page is not in the shard (it joined the index after the read) | no row; where the card has words for none, "not asked: ..." |

Every page of the index is written into its shard, with an empty entry where it has nothing, so "none" and "joined
after the read" are told apart. A page whose rows matched but whose facts the reader has no words for is stored as not
matched, never none. An entry of a shape the code does not know is never read as a fact or as none.

## Two sets of shards, joined when a page is served (D19)

- `s/lists/open/`: sources whose licence lets the fact be shown and reused. Built by `scripts/list-build.ts`.
- The held set (sources shown by permission, reached by no file, feed or export) **is the Red List's own shards today**
  (`s/redlist/`, round 276), left as they are: the hand-off says the existing sources need not move. No list source is
  held, so the loader refuses to build a held set and the page reads the open set only. The model and the paths carry
  the set (`s/lists/held/`), and a card of one set is refused in a build of the other. The round that adds the first
  held list source moves the Red List's entries into that set, so it stays one read per set per page.
- One read per set per page: `now.json` is asked for once in five minutes by an isolate, the page's shard once and then
  held (64 at most), as the Red List's are. With no build in the bucket this is one missed read of `now.json` every
  five minutes an isolate, and nothing else changes.
- Each source is removable on its own: build without it and upload; `now.json` then names the new read.

A row is drawn only where three things hold: the card is marked `shown`, the served read names the source, and the
read's version of it is the card's. A trial's shards, if they were ever uploaded, draw nothing. A build of a version
this code does not describe draws nothing rather than a credit that is not true.

## The shared row

A label, what the source states, and the credit with its version, its licence and the day read:

> **Seed dormancy** physiological (PD) · Rosbakh et al. 2023, Zenodo record 10207191, CC BY 4.0; read 17 December 2026

Two places take rows today, the two where the page already holds server-drawn markup (round 277's): a row of the fact
list in "What it is" (`what`) and a line in "Where it grows wild" (`wild`). The rows ride in those two places after the
ecoregion's, so **`+page.svelte` is not touched** (it is UX-5's) and the page's script does not grow. A card naming
another section is refused by the build and by `cardFaults`: "How cold it gets" and "The record" get their places with
the reviewer's board for the rows. The rows' few styles are written on the markup from the theme's variables, since the
page's stylesheet is scoped to what the page draws itself; the board's round gives them classes.

Every word is escaped where the markup is drawn (`r291b 3`: a fact, label, credit, version or licence holding markup is
drawn as text; an address that is not https is a fault and the card draws nothing).

## The About pages (rule 5)

- **/about/data**: the licences' table ends with one row for each source the served read shows, generated by
  `listTable` from the same cards the species page draws by. No read, no row. Each row says the fact is on the species
  page and in no species file, which `r291c 4` holds (the species file, the CSV and the feed).
- **/about and /about/how** are prerendered and cannot follow the bucket. They are not generated here. Instead `r291a 2`
  fails the unit suite when a card is marked shown and its name is not in `SOURCES` (`src/routes/about/sources.ts`),
  which `r87p` already holds to /about/how's table row for row. So a wave cannot show a source the About pages omit.

## The proof with one real source

The seed dormancy table (Rosbakh et al. 2023; one R workspace, read by `scripts/lists/rdata.ts`, moved from
`scripts/dev/r290-rdata.ts`), as a trial, against the real index of 72,372 pages:

```bash
node --import tsx scripts/list-build.ts "..\Cultifolio v3\bulk" "..\Cultifolio v3\static\s\v3" "..\Cultifolio v3\bulk\data1-counts\lists-trial" --trial seed-dormancy
```

| | The trial build | Round 290's count |
|---|---:|---:|
| Taken | 6,911 | 6,911 |
| None | 64,238 | 64,238 |
| Not matched | 1,218 | 1,218 |
| Not asked | 5 | 5 |

10,170 rows of 10,166 names: 6,486 taken by the exact name, 439 by a homotypic synonym; not taken 2,228 (a Kew species
with no page here), 795 (the name fits two species), 173 (a heterotypic synonym), 40 (no Kew row), 5 (no species in
Kew). 257 files, 1,314,511 B of shards, the largest 6,622 B.

Read back as the page's server reads it (`scripts/dev/r291-proof.ts`: the page's own `listReader`, files in place of
the bucket): Cynodon dactylon takes "non-dormant (ND); physiological (PD)", a row of 355 B; Monstera deliciosa has none
and draws no row; Albuca longifolia (no Kew name) is not asked. With the cards as committed, where none is shown, every
page draws nothing and /about/data lists nothing.

**Why the card is not shown.** The four classes' words are the reader's reading of the file's four codes and are still
to be held against the paper's own definitions (the paper was not fetched; row O7), and the owner has not said yes to
the source. The proof is of the loader, not of the source.

## The tests

| File | What it proves | Before this round |
|---|---|---|
| `tests/unit/r291a-list-loader.test.ts` (20) | What a build takes and refuses; no source shown by this round; the four states; the looser rule not taken; the name rule unchanged; the checksum guard stops a source before its reader runs; a table read by its columns; every page in one shard and the way back to its row; the dormancy reader's words | FAILED on `06f1dd13`: no loader |
| `tests/unit/r291b-list-rows.test.ts` (22) | When a source is drawn; the four states on the page; the row and its escaping; /about/data's rows are the cards the page draws by; one read per set per page; the fixture's source is made up and says so; the pages' scripts carry no source | FAILED on `06f1dd13`: no model |
| `tests/e2e/r291c-list-rows.spec.ts` | On the fixture's made-up source: the row and the line in the HTML as sent; not matched, none and not asked draw no row and never "none"; /about/data's rows; the facts in no species file, CSV or feed; the rows fit at 390 and 1,280 px in light and dark | 1, 3 and 5 FAILED; 2 and 4 passed and must keep passing |
| `tests/unit/r291d-page-as-it-was.test.ts` (3) | The coordinator's condition of 17 December: with no read, or a read that names no source, every fixture page's load holds round 277's markup alone in the two places and null where it was null; with the fixture's read, a page that takes nothing (none, not matched, not asked, in no shard) is equal in every byte to its load with no read; the page that takes its facts differs in the two places only | New. Checked to fail: `\|\| null` dropped in the page's server ("" where null was), and a not-matched page given a row |
| `tests/unit/r290a`, `r290b` | Round 290's, unchanged in what they prove; they now read the name rule and the R reader from `scripts/lists/` | pass |

The fixture (`fixtures/lists.json`) is a made-up source, Testus et al. 2020, with a page of each state. Only
Hesperocyparis lusitanica's fixture page gains rows.

**The browser run before the push** (Chromium and its phone, on the PC under the lease, 17 December): `r291c` with the
nineteen specs that read the changed fixture page or /about/data (r103d, r106c, r156a, r191b, r193b, r244b, r250b,
r276c, r278b, r69p, r79k, r80n, r80u, r82u, r85e, r87p, r219b, r184b, r188b): 191 passed, 1 skipped (r82u's link row, which
skips under 700 px since round 265), none retried. GitHub's gate is the run in every engine.

**The screenshots** (`test-results/r291c-{what,wild}-{390,1280}-{light,dark}.png`, eight, read by eye): the row sits
in the fact list between "Native to" and "Life form" with the list's own label and rule, the credit in the muted ink;
the line sits under the section's first line, above the map. Nothing is cut or scrolls sideways at 390 px.

## Sizes

First downloads at the wire's compression (`scripts/check-bundle.mjs`), this round's build against the build of main's
tip `7023ec5f` in round 285's worktree (round 290 changed no file under `src/`):

| Page | Main's tip | Round 291 | Ceiling or budget |
|---|---:|---:|---:|
| The species page | 287,807 B | 287,818 B | 296,960 B, never raised: 9,142 B under |
| /about/data | 154,552 B | 154,707 B | 204,800 B |

The species page's 11 B are not its script's: no file its script is built from changed (`+page.svelte` is untouched,
and `r291b 7` holds that it reads no card and no row code); the app's entry names every page's file by its hash, and
the data page's file is a new one. /about/data's 155 B are the table's loop.

On a page that takes a fact, a row is about 355 B of HTML (the seed dormancy row above). The shards of one source over
72,372 pages are 1,314,511 B in 256 files, 5,135 B a file on average and 6,622 B the largest; a page reads one.

## After the first commit (17 December)

**The coordinator's three conditions.** The species page's first download is 287,807 B on main's tip `7023ec5f` and
287,818 B here: +11 B, none of it the page's script. `r291d` holds that a page with no read, or that takes nothing, is
what it was.

**Rebased on the train's tip, `af48425b`** (rounds 287 to 290, which main takes before this round is pushed), with no
conflict, and built there under the PC lease on 17 December 2026. The species page's first download: 287,817 B on
`af48425b`, 287,781 B here, 36 B less; the page's script is the same and the difference is the compression's. That
is 9,179 B under the ceiling of 296,960 B. `/about/data`: 154,944 B there, 155,090 B here, +146 B (the list of
sources' markup, drawn only when a read shows a source). The round's own spec and the specs of the pages it touches,
26 files, in Chromium at both sizes: 221 passed, 1 skipped, none failed and none retried. `r291c 1`'s check of the
policy passed in both: no style attribute was refused.

**Rebased again on `a90953f5`**, the train's passed tip (round 269c and three commits of tests on `af48425b`), which
main takes before this round's push; no conflict. Built there under the lease the same night. The species page:
287,972 B on `a90953f5`, 287,914 B here, 58 B less, 9,046 B under the ceiling. `/about/data`: 155,119 B there,
155,214 B here, +95 B. The same 26 spec files in Chromium at both sizes: 221 passed, 1 skipped, none failed;
`r291c 1`'s check of the policy passed under round 269c's changed policy line too.

Before the push, `r291b 7` lost one assertion that read the species page's server for a line of code:
`r85q-source-text` allows no new one (round 292's first push was refused for the same). What it guarded is held by
behaviour in `r291d 3`.

**The rows' styles are style attributes** in the markup the server draws, not rules in a stylesheet (`theme.css` is
not touched). The site's policy allows them (`style-src 'self' 'unsafe-inline'`, `svelte.config.js`). `r291c 1` now
holds it in a browser: the attributes are applied, no `securitypolicyviolation` fires and the console says nothing of
the policy.

**The counts batch, finished** (step 0's left-overs, with scripts that ride on this branch; none of them builds a page
or is read by the site):

- `scripts/dev/r290-data1-sources.ts` gains the descriptions of sources 4 (Howard et al. 2019, storage organs of
  monocots) and 5 (Taylor et al., epiphytes), counted once the owner had brought the files: 4,108 pages matched and
  1,921 with a line; 5,771 pages matched, of which Kew's life form already says epiphyte on 5,622.
- `scripts/dev/r291-usgs-lines.ts`: source 17's example lines. 313,732 polygons read as a stream in 93 seconds; all
  40 example pages get a line.
- `scripts/dev/r291-serp-lines.ts`: source 19's polygons under real pages' places. A line for 1 of the 400 most grown
  American pages, 6 of 200 Californian endemics, 48 of 105 Cuban ones.
- `scripts/dev/r291-gbif-send.ts`: sends the request round 290 wrote, once, by the owner's decision of 17 December
  (D28): validation first, the account read from the environment and never printed or written, no address sent. Sent
  at 00:58 UTC; it fetches nothing.

The figures and the recommendations are in the counts report, outside the repository.

## Not done

- No source is shown, no shard is uploaded, nothing is deployed: the coordinator's steps, after the owner's answers.
- Places for rows in "How cold it gets" and "The record": with the reviewer's board (the hand-off's part 3, point 4).
- The held set for list sources (above): with the first held source.
- /about and /about/how are held by a test, not generated.
- GRIN's two poison classes, GRIIS and the gypsum list are the coordinator's rulings of 17 December (out, out, cut):
  none of the three has a card or a reader here. Their count descriptions stay in `scripts/dev/r290-data1-sources.ts`.
- The seed dormancy words against the paper (row O7).
