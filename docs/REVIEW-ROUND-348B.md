# Round 348b: GloNAF's rows without the areas Kew gives as native

On main 2fade982 (round 348). The reviewer's reply 60 asked how many GloNAF rows name an area Kew's checklist gives as
native for the species. Counted from round 348's trial read, it is 4,235 of the 10,783 pages, 15,101 naturalised
mentions and 2,788 invasive ones (ux-handoff report 2026-12-20-r348-native-count.md). The coordinator then ruled by
the reviewer's own pick, on 20 December 2026.

## What a reader sees

- **A row leaves off every area Kew gives as native for the species** and counts them at its end: "Khabarovsk, United
  States; and in GloNAF's own regions: Russian Far East (temperate part); 1 more area where Kew gives it as native"
  (*Lolium pratense*'s invasive row, Norway left off).
- **A row by continent counts the areas left.** *Lolium pratense*'s naturalised row was "83 areas: …, Europe 3, …" and
  is "78 areas: Northern America 62, Asia-Temperate 9, Southern America 3, Australasia 2, Pacific 1, Antarctic 1; 5
  more areas where Kew gives it as native".
- **Ten areas or fewer left are named**, however many were left off.
- **A whole country is left off where any of its areas is native in Kew.** A country named beside one of its own areas
  still adds nothing.
- **GloNAF's own regions have no Kew area and are never left off.**
- **A row with nothing left is not drawn.** *Picea abies*'s naturalised row stays and its invasive row becomes "United
  States; 2 more areas where Kew gives it as native". Where every area on both rows is native in Kew, the page draws
  no GloNAF row. Its line in "Lists asked for this page" says "not shown: every area it names Kew gives as native": the
  card's own reason, as growth form's "the list gives it as free-standing". It is not "taken", which since round 315
  means a row is drawn (rule 2). 941 pages, among them *Betula nigra* (Connecticut).
- **/about/data's GloNAF note** loses "GloNAF's lists and Kew's range are each shown as given: neither is corrected by
  the other.", which is no longer true, and says why:

  > In GloNAF's terms a plant is naturalised only where it is alien, so an area Kew gives as native for it, in all or in
  > part, is one where the two sources disagree on its native range. Such areas are left off GloNAF's rows and counted
  > at the end of the row ("3 more areas where Kew gives it as native"), and a page where every area is one of them
  > draws no row.

## What changed

- `scripts/lists/loader.ts`: a reader may ask for Kew's places of each page (`places: true`). `quiet` and `word` are
  then told the page's native areas (`ReaderPage`). `loadRows` refuses such a reader when no places were read.
- `scripts/list-build.ts`: reads Kew's distribution file when a reader asks for places, as it did for a scope.
- `scripts/lists/descriptions.ts`: GloNAF's reader asks for places, splits each row's areas by Kew's native range
  (`glonafSplit`), counts the rest, adds `GLONAF_LINE.native`/`native1` at the end, and is quiet where nothing is left.
- `src/lib/dossier/list-cards.ts`: GloNAF's card gains `asked.quiet`, and its note's last sentence is replaced.
- Tests: r348b (new, 9 tests) and r297a 2 (GloNAF's quiet reason among the cards').

## The reviewer's reply 62: a country native in only part of it (D164)

The reviewer passed the round, with one condition. A whole country left off because Kew gives the plant as native in
some of its areas, and not all, may be alien in the rest, so "where Kew gives it as native" would overstate Kew. Counted
on round 348's trial read:
- 458 naturalised rows and 276 invasive rows, on 567 pages, left off such a country. The most common are Japan (169),
  Mexico (78) and France (65) on naturalised rows, and the United States (43) on invasive rows.
- 156 and 100 countries left off were native in Kew in every one of their areas.
- Of the 941 pages with no row left, 99 rest on such a country.

That is more than a handful, so by the reply:
- Those rows only end "…; N more areas where Kew gives it as native, in all or part".
- Those 99 pages' line reads "not shown: every area it names Kew gives as native, in all or part" (the card's second
  reason).
- The note reads "so an area Kew gives as native for it, in all or in part, is one where the two sources disagree on
  its native range".
- An area left off, or a country native in all its areas, keeps the plain clause.
- r348b 7 holds these.

The second trial read, 2026-12-20-28469dbc (bulk\data1-counts\r348b2-trial; not for upload), was built the same way:
- GloNAF's line is unchanged: taken 9,842, none 62,114, not matched 470, not shown 941, not asked 5.
- 359 naturalised rows and 209 invasive rows, on 445 pages, end "in all or part". The other 99 and 67 of the 458 and
  276 rows have no area left to draw, so they draw nothing.
- 99 pages not shown give the second reason.
- The heaviest naturalised row is 481 B (*Elephantopus scaber*); the heaviest invasive row is 439 B (*Elaeis
  guineensis*).
- The heaviest page's rows are 4,139 B (*Bolboschoenus maritimus*). 8 pages are over 3,600 B and 105 over 3,000 B, and
  none is over a ceiling.
- 257 files, 21,288,982 B of shards, the largest 108,150 B.

## The trial read

Read 2026-12-20-356076d1, built from round-348b with the corpus and the ground tally of 17 December (bulk\data1-counts\
r348b-trial; not for upload):

- **GloNAF:** taken 9,842, none 62,114, not matched 470, not shown 941, not asked 5. 941 is the count's number of
  rows whose every area is native.
- **The other ten cards'** lines are the same as round 348's trial read.
- 257 files, 21,279,894 B of shards, the largest 108,038 B.

## The page's rows (the ceiling is 6,000 B, D161)

| | Round 348 | Round 348b |
|---|---:|---:|
| Pages drawing the naturalised row | 10,783 | 9,842 |
| Pages drawing the invasive row | 3,730 | 3,403 |
| Heaviest naturalised row | 421 B (Senecio dubitabilis) | 465 B (Elephantopus scaber) |
| Heaviest invasive row | 431 B (Lepidium densiflorum) | 439 B (Elaeis guineensis) |
| Heaviest page's rows | 4,079 B | 4,123 B (Bolboschoenus maritimus) |
| Pages over 3,600 B | 13 | 8 |
| Pages over 3,000 B | 79 | 104 |

No row is over its ceiling and no page over 6,000 B (scripts/dev/r297-lines.ts, which exits 0). A row holds fewer
names but one more clause, so some rows and pages grow a little.

The eight pages over 3,600 B: Bolboschoenus maritimus 4,123, Cyperus esculentus 4,015, Juncus acutus 3,790, Drosera
intermedia 3,757, Lemna gibba 3,723, Prunella vulgaris 3,686, Zannichellia palustris 3,648, Heteropogon contortus
3,640.

## The pictures

At 390 px, light, from a dev server on the trial read: *Lolium pratense*, *Picea abies* and *Lantana camara*'s rows and
"Lists asked" lines; *Betula nigra*'s line; /about/data's note. They are in the reviewer's file of this round.

After reply 62, from the second trial read: *Lantana camara*'s two rows (the naturalised one "in all or part", the
invasive one not) and *Duranta erecta*'s naturalised row; *Casimiroa edulis*'s line with the second reason;
/about/data's note with the new words. They are in the same file, under reply 62.

## Offline install

None added: the change is in the build and in the card's words.

## Checks

- r348b on 2fade982: all 9 tests FAILED (the rows named every area, the reader read no page's places, the card had no
  reason of its own, the note's old words). With the change: 9 passed.
- Under the lease, 20 December: svelte-check 0 errors. The whole unit suite: 928 files passed, 1 skipped, and 1 FAILED,
  r297a 8, on the loader's new refusal: it loaded GloNAF with no page's places. It now gives them (native only in Great
  Britain, so its rows are as before).
- After that: the house rules (`r85*`, `r84a`, `r87p*`) and the list tests (`r291*`, `r297*`, r333a, r346a, r348b):
  50 files and 589 tests passed.
- Combined with round 308b (D126) on round-348b-308b from 2fade982, under the lease, 20 December:
  - Chromium and phone, 32 specs: the lists, the About pages, the budget specs, and every spec that opens
    /about/corrections. 316 passed, 1 skipped, no retry.
  - First downloads: the species page 270,084 B (ceiling 296,960), /about/how 218,926 B (ceiling 225,280),
    /about/data 162,766 B, the front page 197,800 B.
  - WebKit and phone-WebKit: the budget specs, r291c, r297c, r87p-pages and r196b. 96 passed, no retry. No spec was
    added or changed, so Firefox was not run.
  - No file is added to the offline install.
