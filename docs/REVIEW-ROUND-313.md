# Round 313: the fifteen area names as Kew's file writes them

20 December 2026. The owner's D54 (all fifteen renamed, before 16 January), built to the plan of 17 December as the
coordinator accepted it (D57, D58) and the reviewer's reply 20. The branch stands on main 8171b33d. It rides one
train and one corpus run with round 308.

## What a reader sees

- Fifteen regions take the names Kew's checklist gives them: Cocos (Keeling) Is., Central American Pacific Is.,
  Czechia-Slovakia, Gambia, Kirgizstan, Leeward Is., Panamá, Sudan-South Sudan, Suriname, Eswatini,
  Türkiye-in-Europe, Türkiye, Yakutiya, NW. Balkan Pen. and DR Congo. They were Cocos (Keeling) I., C. American
  Pacific Is., Czechoslovakia, The Gambia, Kirgizistan, Leeward Is. AB Ant, Panama, Sudan, Surinam, Swaziland,
  Turkey-in-Europe, Turkey, Yakutskiya, Yugoslavia and Zaïre.
- Ten of those regions' pages say, under the heading: "The scheme’s 2001 edition names this area “Turkey”." The name
  is the scheme's 2001 table's, in its spelling ("Zaire", "Gambia, The"). The other five get no sentence: for four,
  the 2001 table already writes Kew's name, and Leeward Is. is the same in both.
- Fourteen old addresses lead to the new ones with a 301, the query kept: /region/turkey to /region/turkiye, and so
  on (the table below). /region/panama stays Panamá's own address.
- Typed in the search box, an old name finds the region, shown under its name now: "Yugoslavia" offers NW. Balkan
  Pen., "Turkey" offers Türkiye. A species search by "turkey" still finds the plants native to Türkiye.
- A species page names each area of its range as the table does, by the area's code, whatever its stored file says.
- The note beside every species page's range: "...as Kew's World Checklist records ranges and names them, some of
  them areas, not countries, such as NW. Balkan Pen. or Lebanon-Syria". It said "some under historical names such
  as Yugoslavia or Czechoslovakia".
- /about/how, #regions: "...under the names Kew's checklist gives them, some of them areas, not countries (NW. Balkan
  Pen., Lebanon-Syria). A species page names them as Kew does and says so beside the range. Fifteen had other names
  here before (Yugoslavia, Zaïre): typed in the search they still find the region, and their old addresses lead to
  it." The last sentence is new words beyond the plan; it is for the reviewer.
- /about/data, EGDI's row: "Partly covered, under half of the region: NW. Balkan Pen. (7.9%), ..." It said
  "Yugoslavia (7.9%)". This is the mapped-rock session's file (`ground-covers.ts`); the change is the area's name only.

| Old address | New address |
|---|---|
| /region/cocos-keeling-i | /region/cocos-keeling-is |
| /region/c-american-pacific-is | /region/central-american-pacific-is |
| /region/czechoslovakia | /region/czechia-slovakia |
| /region/the-gambia | /region/gambia |
| /region/kirgizistan | /region/kirgizstan |
| /region/leeward-is-ab-ant | /region/leeward-is |
| /region/sudan | /region/sudan-south-sudan |
| /region/surinam | /region/suriname |
| /region/swaziland | /region/eswatini |
| /region/turkey-in-europe | /region/turkiye-in-europe |
| /region/turkey | /region/turkiye |
| /region/yakutskiya | /region/yakutiya |
| /region/yugoslavia | /region/nw-balkan-pen |
| /region/zaire | /region/dr-congo |

## What changed

- **One source of the names.** `scripts/dev/r313-area-names.ts` reads the columns `area_code_l3` and `area` of Kew's
  `wcvp_distribution.csv` and writes `fixtures/kew-area-names.txt`, one line a code and its name, headed by the
  file's release: version 16 of the checklist (README_WCVP.xlsx), extracted 4 June 2026. It stops if a code has two
  spellings or a name two codes. Read on 20 December: 368 codes from 1,994,029 rows, one spelling each.
- **The two tables** (`src/lib/dossier/tdwg3.json`, `src/lib/browse/tdwg-levels.json`) take those names. Bouvet I.
  (BOU) has no row in Kew's file and keeps the scheme's name. Each file's layout is unchanged but for the fifteen
  names; the levels' source line says where the names come from and names Bouvet I.'s exception.
- **The builder stops on a name Kew changed.** `kewAreaCheck` (`src/lib/dossier/tdwg.ts`) reads every distribution
  row a `--bulk` build loads (`scripts/bulk-load.ts`). A row whose name is not the table's, or whose code the table
  lacks, stops the load with each one named, and the message says what to do: the names file made again, both
  tables renamed, the old name added to `FORMER_NAMES`, its address's redirect tested.
- **The former names** (`src/lib/dossier/former-names.ts`, `FORMER_NAMES`): the site's fifteen old names, and
  "Zaire" and "Gambia, The" of the 2001 table, 17 rows. They are read as their areas wherever a name is read: the
  index's origins (`regionOfOrigin`, so region pages, filters, counts, chips and the sitemap's counts), the search
  box (`suggest.ts`), the species search's words (`search.ts`'s `placeWords`, `postings.ts`'s `entryWords`), the
  front page's groups and boxes (`regions.ts`, `catalogue.ts`), the builder's reading of a locality (`tdwgCode`),
  the collection lens on a reader's device (`lens.ts`) and the wide-origins list (`wide-origins.ts`). None is shown
  as an area's name. They stay after the corpus run, for the search, the old addresses and a device holding an
  older index.
- **A region alone in its group on the front page** is grouped under its name now (`regions.ts`'s `broadRegion`),
  so an index of before the round does not make a group called "Turkey".
- **The region route**: an address of a former name answers 301 to the region's own, its query kept
  (`regionByFormerSlug`). The page's data carries `name2001`, ten rows of the round's own (`NAMES_2001`).
- **The species page** names its range's areas by code (`rangeNamedByCode`, in the page's load), for native,
  introduced, reported, extinct and doubtful. It returns the same object where nothing changes.
- **The aliases** "Central American Pacific Is." and "Leeward Is." are removed: both are now a region's own name. The
  generator (`scripts/dev/r87-tdwg-levels.ts`) now leaves a former name out of the aliases by its own rule.
- **A fill**, `--fill area-names` (`src/lib/dossier/area-names-fill.ts`, offline, with `--dry-run`): sets every stored
  area name to the table's by its code. It does not write the index.

## What was not done, and why

- **The scheme's 2001 table is not committed.** The ten 2001 names stand in a table of the round's own (`NAMES_2001`),
  checked by hand against `tblLevel3.txt` of github.com/tdwg/wgsrpd (9,933 B, sha-256 beginning 7eaf281d), held at
  `bulk\data1\r313-wgsrpd-level3\`. The repository states no licence (no licence file, GitHub's licence field empty,
  nothing in README.md or the edition's two pages), so no line of it is in the repository and no fixture of it
  exists.
- **That file was fetched before the owner was asked.** On 17 December at 17:02 and 17:03 UTC the DATA-1 session
  fetched `tblLevel3.txt`, `tblLevel4.txt` and `level3/level3.dbf` of that repository into its scratchpad for this
  round's plan. No list the owner had approved covered it. The owner said yes to `tblLevel3.txt` on 18 December (D91),
  after the fetch; the other two files were deleted on his word the same day.
- **The generator of `tdwg-levels.json` was not run again.** It needs TDWG's tblLevel1, tblLevel2, tblLevel4 and
  tblGazetteer, which are not on the PC, and fetching them would be a download. The same result was made by hand:
  the fifteen level-3 names set, and the two aliases its own rule would now drop removed. r313a 3 holds that no alias
  equals a region's own name, for every alias.
- **A pinned region's stored label** is left as it is. The reviewer's optional lookup (reply 20) was tried: a pin's
  label is the view's title ("Native to Turkey"), which does not begin with the area's name, and the region data is
  read on the server only, so the lookup would be more than a lookup. The pin's address follows the 301, and the
  label shows the old name until the reader pins again.
- **The index step does not run the area check** where Kew's file is there, as the plan proposed. The check runs in
  every `--bulk` load, which is where a new Kew file enters.

## The search box, as run

- "Sudan" shows one row, the region Sudan-South Sudan: the country Sudan's preset is that one region, so the box
  makes the two one row (its rule for a country that is a single region). The plan expected two rows.
- "Leeward Is." is LEE's own name now and no longer offers the Society Islands' group (SCI). A reader who types it
  for the Society Islands finds Leeward Is. (LEE), and finds the Society Islands by their own name.
- "Turkey" offers Türkiye; "Yugoslavia" NW. Balkan Pen.; "Zaire" DR Congo. No row shows an old name.

## The corpus

The fill read over the live corpus (`static\s\v3`, writing nothing, under the lease): 73,367 pages read in 47 s;
15,304 pages hold one of the fifteen old names, 29,984 areas in all; none without a range. By name: Turkey 4,242,
Yugoslavia 4,071, Panama 3,452, Czechoslovakia 3,300, Zaïre 2,412, Turkey-in-Europe 1,909, Leeward Is. AB Ant 1,905,
Sudan 1,747, Kirgizistan 1,670, Swaziland 1,620, Surinam 1,612, Yakutskiya 1,149, "Gambia,  The" 615, C. American
Pacific Is. 160, Cocos (Keeling) I. 120. The plan's 14,192 counted native areas only.

The corpus plan (`corpus-plan-r313-r308.txt`, outside `scripts/`) runs round 308's fill, this fill, one index, img,
upload and the live check, then a read-back that no stored page names an old area.

**The list shards hold no area name.** The one card that writes areas (GloNAF) is not shown and is in no live read;
built after this round, it takes Kew's names from the table (`scripts/lists/descriptions.ts`'s `AREA_NAME`). No new
list read is needed.

**Held page HTML** is keyed by the deploy's version (`src/hooks.server.ts`), so the deploy lets go of every held page,
and the new range note is served at once.

## First downloads, built on the PC (main 8171b33d, then the round)

| Page | Main | Round 313 | Change |
|---|---|---|---|
| Species page | 269,363 B | 270,008 B | +645 B (ceiling 296,960) |
| Front page | 197,126 B | 197,700 B | +574 B |
| /about/how | 218,140 B | 218,728 B | +588 B (ceiling 225,280) |
| /about/data | 161,819 B | 162,321 B | +502 B |
| /region | 126,457 B | 126,959 B | +502 B |
| A region's page | 168,140 B | 168,825 B | +685 B |

About 500 B is the former names, read in the shared search and region code; the rest is each page's own words.

## Offline install

No file added.

## Tests

- **r313a** (unit, 17): the names file against Kew's 368 and Bouvet I.'s exception; both tables equal it; the builder's
  check names each row that differs; each place a former name is read; no alias equals an own name; the ten 2001
  names and the fourteen moves, made by the address rule itself; `rangeNamedByCode`; the fill (dry run, write, a
  second run changes nothing); the range note's and /about/how's words.
- **r313b** (unit, 6): over a corpus read through its files, the fourteen 301s one by one with the query kept,
  /region/panama 200, a renamed region's species counted from an index of before the round and of after, the
  search box, and the sitemap (the new addresses, none of the old).
- **r313c** (Chromium, phone, WebKit): a renamed region's heading and 2001 sentence, an old address followed with its
  query, /region/panama with no sentence, and a fixture page built before the round named by its codes.
- Changed with the round: r82u (the range note), r87c (/region/gambia), r297a (GloNAF's GAM is "Gambia"), r301b 15
  (EGDI's line).

## The checks before the push (on the PC, under the lease)

- House-rule tests, the whole unit suite and svelte-check: 925 files, 10,399 tests, after the four tests above were
  changed (r86s failed once on a port another file held, and passed alone); svelte-check 0 errors.
- Specs of the pages the round touches, at the gate's workers, Chromium and phone (29 files: the region, browse,
  search, about and species specs, the smokes and the budget specs): 354 passed. r313c 3 failed on its own pattern
  ("South Sudan" holds "Sudan"), mended; smoke-3's photo viewer test passed on its retry, then 20 of 20 with no
  retries; r313c then 3 of 3.
- WebKit and its phone: r313c and the budget specs, 54 passed. Firefox: r313c, 3 passed.
- Rounds 313 and 308 merged in a scratch worktree: one conflict, the `--fill` error list's line in
  `scripts/build-dossiers.ts`, where each round adds its fill's name (resolved as both: "ecoregions, ground, area-names,
  commons-record, ..."). On the merge the whole unit suite passed (927 files, 10,426 tests) and svelte-check found 0
  errors.
