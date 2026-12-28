# Corrections

`corrections.json` is the public list of what was wrong on a species page and what was done about it, shown at
/about/corrections. The editor adds an entry by hand once a problem a reader reported (the desk's Problems) or one found
otherwise has been checked against its source, newest first:

```json
{ "day": "2026-12-02", "page": "copiapoa-cinerea", "what": "The range included Peru.", "whose": "source", "source": "GBIF", "done": "reported" }
{ "day": "2026-12-03", "page": null, "what": "Rain in inches was rounded twice.", "whose": "site", "done": "fixed", "round": 146 }
{ "day": "2026-12-04", "page": "welwitschia-mirabilis", "what": "A photograph's subject was disputed.", "whose": "source", "source": "iNaturalist", "done": "left", "reason": "The observation's identification is research grade." }
```

`whose` is `source` (with `source` naming it) or `site`; `done` is `reported` (to the source), `fixed` (with the `round`)
or `left` (with the `reason`). The unit tests refuse an entry that does not hold.

Round 264 (the owner's decision of 14 December 2026): `done` may be `withheld`, which keeps one source's figure off one
page where other sources contradict it. It needs the page, `whose: "source"` with `source`, the `reason`, `against` (the
sources that contradict it, by name) and `withheld`: the size table's source, the figure as that source writes it, its unit
and what it is. scripts/size-table.ts leaves the figure out of the table and lists it in size-refused.tsv; an entry whose
figure is not that source's row on that page stops the table.

```json
{ "day": "2026-12-14", "page": "chamaedorea-seifrizii", "what": "PalmTraits 1.0 gives the stem a maximum height of 0.25 m.", "whose": "source", "source": "PalmTraits 1.0", "done": "withheld", "withheld": { "table": "palmtraits", "figure": "0.25", "unit": "m", "what": "stem maximum" }, "reason": "two other sources give the plant many times that height", "against": ["RBG Victoria's HortFlora: trunks to 3 m", "UF/IFAS: 4 to 12 feet"] }
```

`wild-theft.json` (round 433) is the short list of plants known to be taken from the wild illegally: every place shown or published for one is
rounded to 0.1 degree. Each entry has the page's `key`, the plant's `name`, one published source (`title`, `publisher`, `url`, the `day` it was
read) and `words`, a quotation of fewer than 15 words that says so. No place is written in it. `src/lib/server/wild-theft.ts` reads it, its
`checkWildTheft` says why an entry does not hold, and the unit tests refuse one. The pages, the data files and the export follow as soon as the
code is live; the plant sheets My plants reads are written by the index step, so a new entry asks for one.
