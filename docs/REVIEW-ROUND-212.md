# Round 212: LLIFLE for cacti and succulents, read again (7 December 2026)

The review hand-off's 81 (decision 10) is round 201's, live since merge6: "Where growers write about this species", a
line of searches under Cultivation (src/lib/ui/ref/growers-sites.ts). Round 201 left cacti and succulents with no line
and LLIFLE to the coordinator. On 6 December the coordinator decided: LLIFLE as a link to its own search box on
llifle.com, labelled as a search; PlantZAfrica out until its own-page links; own-page links later, from Wikidata, in a
planned walk. This round was to add LLIFLE. It adds nothing to the site: the search does not work for a reader.

## LLIFLE

- Its search box is a form on every page (`/custom_search_engine`, with three hidden fields: `cx`, `cof`, `ie`). The
  address the form makes answers 200 with the name in its box.
- The results are drawn by a script the page loads over plain http: `http://www.google.com/afsonline/show_afs_search.js`,
  on a page that llifle.com serves only over https (an http address is sent to https). A current browser blocks a
  script fetched over http on an https page. In the app's own browser on 7 December, `Copiapoa cinerea` showed the box
  and no results; the page asked for nothing from google.com, and logged "google not found yet" about 500 times.
- So a link would land a reader on an empty page under a label that promises a search. Round 201's line promises a
  search that answers ("each search checked on its day"), and rule 2 forbids a link that reads as more than it is.
- No other address reaches a name. A species page's address carries LLIFLE's own number
  (`/Encyclopedia/CACTI/Family/Cactaceae/<number>/<name>`). `/Encyclopedia/CACTI/Family/Cactaceae/Genus/Copiapoa/`
  answers 404. `/Encyclopedia/CACTI/Species/all/?q=Copiapoa` answers 200 but ignores the query (no "Copiapoa" in it).
  The genus index draws its list by script.
- Wikidata holds no LLIFLE property (`wbsearchentities`, type property, "LLIFLE": none), so the later own-page round
  cannot give one either.
- Left out, the coordinator agreeing on 7 December: not to be tried again until one of these three changes (the results
  script over https, an address made from a name, or a Wikidata property). Cacti and succulents keep no line, as /about/how says. An LLIFLE link needs its index of names read once
  with its day (round 201's note), and that is a corpus step and the owner's call on LLIFLE's terms.

## PlantZAfrica

- Round 201 links it (live since merge6), against the coordinator's decision of 6 December for this round. Its search
  answers a script with 403. In the app's own browser on 7 December, `Haemanthus coccineus` gave "25 results found".
  So it serves readers, and round 201's check (opened in a browser) holds.
- It stays (the coordinator, 7 December: what a visitor's browser gets is the test; the earlier "leave it out" came
  before round 201's browser check).

## The link check

`scripts/dev/r212-links.mjs` (new; not in the gate, it reaches outside sites): asks each site in round 201's table for its
own `example`, with a plain client name, and prints the status and whether the name is in the answer. A 403 is said as
"refused to scripts, checked in a browser on" the table's day, and is not counted as broken. Run on 7 December 2026:

| Site | Answer |
|---|---|
| the Pacific Bulb Society's wiki | 200, the name in the answer |
| PlantZAfrica | 403, refused to scripts, checked in a browser on 2026-12-04 (and 25 results on 7 December) |
| Trees and Shrubs Online | 200, the name in the answer |
| the American Orchid Society | 200, results drawn by script |
| the International Carnivorous Plant Society | 200, the name in the answer |

No `checked` day moved: the table's days are round 201's browser checks.

## Runs

None: nothing the site serves changed. The draft of 6 December (a second table and component beside round 201's) was
removed before this record, unused.
