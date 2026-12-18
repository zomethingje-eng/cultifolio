# Round 326: the soil card, shown, and the data page's pages not in the download

19 December 2026. O14, the owner's D108: the last of the four mapped-ground cards. With it comes the figure the
reviewer's replies 48 and 49 asked for: how many pages each list source was not asked for because their GBIF records
are not in the download that was read. These are the branch's last two commits (D126). docs/REVIEW-ROUND-324.md gives the branch.

## The soil card

- In "How cold it gets", a page with a habitat climate takes the card's row, labelled "Soil, coldest month’s minimum
  · modelled · 0 to 5 cm deep". For example, *Nerium oleander*: "median 8.9 °C across its 539 places · 10th to
  90th percentile 2.5 to 18.6 °C · SoilTemp, Lembrechts et al. 2022, version 2, CC BY 4.0 · a model fitted to soil
  loggers, not a measurement at these places".
- On a page with a climate but no night's lows read (*Choisya ternata*), the section holds the sentence saying why no zone
  is derived and then the soil row alone.
- The closed list gains the card's line on every page. A page with no habitat climate is not asked (code 25). A page
  takes no entry only where fewer than three of its cells hold a value on the map (`soilTally`; a cell with no land
  pixel holds none), and says so in the card's own words: "no entry: fewer than three of its places have a value on the
  map" (46 pages, *Astelia chathamica* among them). The coordinator's word of 19 December: never a bare "no entry".
- /glossary gains "Soil, coldest month’s minimum", the words held since reply 33 (`SOIL_GLOSSARY`). They are written
  out in the page, as r198a reads the glossary's `<dt>` and `<dd>` text, and r198a holds them equal to `SOIL_GLOSSARY.text`.
- /about/data gains the card's row, and the footer's count reads 25. /about/how and /about name SoilTemp
  (Lembrechts et al. 2022).

## The pages not in the download

- `scripts/lists/loader.ts`: the read counts, for each source, the pages whose entry is code 24 ("its records are not
  in the download that was read"), and writes it into now.json's `sources` as `notInDownload`, only where there are some.
- `src/lib/dossier/lists.ts`: `ListNow`'s sources gain the optional `notInDownload`. It is the type alone, and
  `LIST_SECTIONS` is untouched.
- `src/lib/dossier/not-in-download.ts`: the sentence, from the rows /about/data lists, in the table's order:
  - Where every source read gives the same figure on the same day, one sentence: "In the read of 19 December 2026,
    SoilTemp (Lembrechts et al. 2022), USGS State Geologic Map Compilation, EGDI 1:1M surface lithology of Europe and
    Ultramafic soils of the Americas (Dryad) were not asked for 16,218 pages, because those pages’ GBIF records are
    not in the download that was read."
  - Where they differ, each source's row gives its own figure after its day, "; not asked for 900 pages whose records
    are not in the GBIF download that was read", and there is no sentence (reply 49's ruling, B's form).
  - Where none gives a figure, nothing.
- /about/data prints the sentence after the paragraph that says what each list word means.

## Of the 16,218, the pages a reader would expect each card on

These were counted offline from the 17 December tally and the page files, and nothing was written.

| Card | Pages | How counted |
|---|---:|---|
| Soil | 16,218 | All of them have a habitat climate: the fill marks "not derived" only after a page passes the climate checks |
| USGS | 2,190 | Native in the 48 lower states or DC, the regions half or more of whose 0.1° points lie on the map's raster |
| EGDI | 2,297 | Native in a region of the map's cover file (2,161 counting only the regions marked held) |
| Ultramafic | 6,271 | Native in a region of its 96, as counted for round 323 |

## The read built on this tree

```
npx tsx scripts/list-build.ts <bulk> <corpus\s\v3> <out> --ground bulk\data1-counts\ground\ground-tally-2026-12-17.jsonl
```

The trial read 2026-12-19-42b9637e was built for the pictures and is not for upload. Its counts match the plan's
expected lines exactly:

| Card | Taken | No entry | Not shown | Not asked |
|---|---:|---:|---:|---:|
| Soil | 38,023 | 46 | 0 | 35,303 |
| USGS | 6,644 | 150 | 145 | 66,433 |
| EGDI | 5,118 | 117 | 145 | 67,992 |
| Ultramafic | 200 | 15,226 | 145 | 57,801 |

- Every source gives `notInDownload` 16,218.
- The read holds 257 files and 13,664,899 B of shards, the largest 71,453 B.
- The read to upload is built after the reviewer reads the pictures, and the upload is the coordinator's step.

## Tests

- r326a (new):
  - every source named, with the figure, in the table's order;
  - one source: "was";
  - differing figures: each row its own figure after its day, and no sentence;
  - no figure, a figure of 0, a row not read, or no read: nothing.
- r291a: a source's `notInDownload` is the count of code 24 in the read's own shards, and is absent where there is none.
- r326b (new): a soil page with no entry says the card's words; two cells with a value give no entry and three a
  line; no card of the four that is shown says a bare "no entry".
- r198a: 59 entries, and the soil entry's text equals `SOIL_GLOSSARY.text`.
- r301b: the soil card is no longer "not on /glossary".
- The tests holding the cards shown, and r87p's sources and data names.

## Offline install

This round adds no file to the offline install.

## Running the units

- The whole unit suite, run from Git Bash (through pc-lease.mjs started there, so the PowerShell under it kept bash's
  PATH), found GNU tar (`/usr/bin/tar`), which reads `C:\…` as a remote host named "C:": 38 tests in 17 files failed,
  the zip readers and r333b (`wcvpFileDay`'s `tar -xOf` of the README returns no day), the same way every run.
- With `C:\Windows\System32` first on the path (`C:\Windows\System32\tar.exe`, as on the hook and on GitHub), the suite
  passed on the round's tip: 908 files, 10,005 tests, 12 skipped. Run the units from PowerShell, or put that folder first.

## The spec runs before the push

- r198b 2's glossary count is 59 with the soil temperature's entry (it failed at 58 in chromium, Firefox and WebKit).
- r208b 8 at 1,280 px failed both tries in chromium on the round's tip (99 px with scripts off, 121 with them). It is
  main's: on main's tree (d2d9023e) it failed 2 of 10 with the same figures, and on the round's tree it passed 10 of 10;
  docs/GATE-FAILURES.md's LATE DRAW row from round 271's PC run (r208b 8, 1,280 px) is the same fault. Not mended here.
