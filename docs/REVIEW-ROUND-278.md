# Round 278: the type specimen on the species page (UX-4's round 113)

The owner's decisions of 15 December, row 9: rule B with the guard, the elimination test and UPS's 1600 as no year; no
basionym required; a typified or lead name Kew marks Invalid or not validly published left out, and counted; the
reviewer's calibration count run alongside (in the hand-offs folder's decision counts of 15 December).

## What a reader sees

In the names block, after "Published in" and before Elsewhere:

> **Type specimen:** the holotype, at SGO, collected 1856, of *Echinocactus humilis* Phil. (the GBIF record); 2
> duplicates. (GBIF's type specimens, CC0 and CC BY records only; download doi:10.15468/dl.mmhn4x of 2026-12-14.)

The sheet's name is given where it is not the page's (a basionym, a homotypic synonym, a spelling). The lead is the
holotype, else the lectotype, else the neotype; else a duplicate of the type (isotype, syntype and kin), with how many
more; else an epitype. "Type specimen" is a glossary word. A page where records were found and none is named says so,
and why: "records found, none named here", each left out by the rule, herbaria disagreeing on which sheet is the type,
or a name another page holds too. A page where none was found says "none among the openly licensed records read", never
that the name has no type. A page not read, or with no entry in Kew's checklist, has no line.

## The rule (src/lib/dossier/type-specimen.ts)

- **Read from**: GBIF's type-only download of preserved specimens (doi:10.15468/dl.mmhn4x, 14 December 2026, 3,251,660
  rows), CC0 and CC BY records only, the herbarium's own specimens (PRESERVED_SPECIMEN), against Kew's WCVP names.
- **A, the typified name**: the record's typified name is the page's name, or one Kew files under the page's entry as
  homotypic or a spelling, with Kew's author. A record whose years contradict its status is not read.
- **B, the identification alone** (no typified name): the herbarium's name for the sheet is such a name, with Kew's
  author, the status is a holotype, lectotype, isotype, isolectotype, syntype or isosyntype, and the sheet was collected
  no later than the year of the name bearing the type (a new combination's basionym). Never a neotype or epitype so.
- **The guard**: herbaria that disagree on the lead name none; the page says records were found and why.
- **The elimination test**: a B record is left out where Kew places under the species a name not homotypic with it (a
  heterotypic synonym, or an accepted infraspecific taxon other than the autonym and the names under it) published in
  the record's year or later, or in no known year: the sheet may be that name's type.
- **UPS's 1600**: the Linnaean herbarium dates sheets of no known year 1600; a B record of 1600 has no year, so it is not
  read. An A record keeps its line, with no year said.
- **Row 9**: no basionym required; a record on a name Kew marks Invalid or not validly published is left out.

## The counts

Over the download and the trial's 70,372 pages:

- 3,251,660 rows read, 71,997 placed on a page. The main reasons a row was not placed: no status the page shows
  (1,783,261), a name no page holds (971,864 by identification, 159,167 by typified name), not CC0 or CC BY (89,704),
  not a preserved specimen (43,692), and, under B, no year or one after the name was published (47,668 and 32,707).
- Left out of a line: 28,577 records a heterotypic name could own (the elimination test), 252 on UPS's 1600, 48 on a
  name Kew marks invalid.
- **14,934 pages with a type line** (63 of the 1,000 most grown): 5,562 holotypes, 1,260 lectotypes, 66 neotypes, 8,034
  pages with duplicates only, 12 with an epitype only. 55,438 read with none.
- 13 pages lose a line to the invalid-name rule (14,947 before it). Twelve of them are sheets of infraspecific names
  Kew marks Invalid, seven of those "genuinus" or "vulgaris" names for the typical variety, which are often the
  species' own type material. They are listed for the owner with the decision counts.

The module, run over the download and the 70,372 pages of the trial's list (scripts/dev/ux4-type-verify.ts), gives the
count script's 14,934 pages and the same lead record on every one.

## Rule B's check, and what it can and cannot show

The reviewer's calibration (decision counts of 15 December, figures (1) to (4)) ran rule B over the sheets that also name
the name they typify, and passed the same tests: 3,633 sheets after the elimination test, of which rule B found the
typified name for 3,468 (95.5%). Of the 165 it missed, 140 typify a name no page holds and 25 another page's name; none
typifies a name Kew sinks under the page. Before the elimination test the same sample was wrong or unknown on 17.1%, and
on 11.1% pointed at a sunk name: the test removes exactly that error.

**It is a proxy, and the page claims no more.** The herbaria that fill the typified name are not the ones rule B mostly
reads. The sample comes mostly from CJBG (3,187 of 8,671 at the first stage), NSW, Munich and Meise; rule B mostly reads
others, which leave the field empty (the reviewer names K, P, MO and US; this round did not count rule B's leads by
herbarium). And the spread by herbarium is
wide: at the first stage, none of UNAL's 310 sheets pointed at a heterotypic name, but 27 of Berlin's 96 did. So:

- Every line whose lead is read by rule B says the sheet is the type "as the herbarium records it" (the field's
  `recorded`, set by the fill; the words in `typeHtml`). What is left after the test is the herbarium's identification
  differing from Kew's, which no rule here can see; the line attributes it and does not assert it.
- /about/how says what rule B takes, what it leaves out, and the check: 3,468 of 3,633, none of the misses a sunk name,
  with the download's DOI and day (doi:10.15468/dl.mmhn4x, 14 December 2026), and that the check is a guide, not a proof,
  because its sheets come mostly from other herbaria.

## The invalid-name rule and *Atriplex polycarpa*

The reviewer asked whether Kew holds two rows for *Obione polycarpa* Torr., one invalid and one valid. It does not: Kew's
names file (WCVP, as on the PC) holds one row, 2387395, Invalid, "nom. nud.", 1848, and the accepted *Atriplex polycarpa*
(Torr.) S.Watson (2665678, 1874) names that row as its basionym. So the rule read Kew as it stands. Of the 13 pages that
lose a line, it is the only one whose dropped sheet typifies the basionym of the page's own name (the twelve others are
"genuinus"/"vulgaris"-type infraspecific names that are no accepted name's basionym). Across Kew's file, 70 accepted
species have a basionym row marked invalid. Whether to read such a sheet (the name as later validated keeps the
collection) is put to the owner with the decision counts; this round follows the rule as decided.

## The species page's first download

**296,762 B** (136 B under round 277's 296,898 B, 198 under the ceiling of 296,960 B; measured on 280, 276 and 277).
Drawn in Elsewhere as markup with Term, the line took the page over the ceiling. So the server draws the whole paragraph: `typeHtml`
(src/lib/dossier/type-specimen.ts) returns `<p id="type-specimen">…</p>`, and Elsewhere puts it in place with one
`{@html}` and no block of its own; the bytes came from the line's own markup and Term's import in Elsewhere. The
reviewer's list moved "Published in" to the server too (`publishedHtml`, src/lib/ui/ref/published-html.ts): Elsewhere
takes the two lines as one `head` string and drops its own block for the citation, which more than pays for the type
line. The word
"Type specimen" links to its glossary entry as Term does before a page starts (round 214), so `terms.ts` gains no tip.

Every name and figure in that markup is escaped on the server by `esc` (src/lib/ui/ref/server-markup.ts): the status,
herbarium and year, the typified name, the GBIF record's address (as an attribute), the duplicates and the source line
with the download's DOI and day. r278a 8 draws a line whose herbarium, name, address and source hold `<`, `&` and a
script tag and finds each as entities, never as markup. The record's address is a fixed https://www.gbif.org/occurrence/ prefix and the
record's id, and the builder places no record whose id is not digits (r278a 9); GBIF's ids are numbers, so the
counts should not change; the fill's line of counts will show any "no GBIF id".

## The reviewer's list of 15 December

- **"None" said where records were found.** Where herbaria disagreed on the lead, or every sheet found was left out
  (invalid, the elimination test, UPS's 1600), or the sheets named a name two pages hold, the fill wrote `none`, and
  the page said "none among the openly licensed records read". Records were found and held back, so that is not none.
  Those pages are now `withheld`, with why, and say "records found, none named here" and the reason. /about/how says
  what the code does.
- **No Kew entry.** A page with no entry in Kew's checklist can never be matched, so it was "not asked" said as none.
  It now has no field, and a field from an earlier run is taken away.
- **/about/how's GBIF row** names the type specimens and says they are CC0 and CC BY records only, each licence linked
  (r84a's rule for the table).
- The counts above split "read with none" no further: the fill's last line now gives the withheld (by why), the none
  and the pages with no Kew entry, on the live run.

## For the coordinator: putting it live

1. Copy the download to the bulk folder as `types.zip`, with `types-download.json` beside it:
   `{"doi": "10.15468/dl.mmhn4x", "day": "2026-12-14"}`.
2. `npx tsx scripts/build-dossiers.ts --fill types --bulk bulk` (offline, about 3 minutes; a second run writes
   nothing), then the index and the upload as for any fill.

## Tests

- tests/unit/r278a-type-rule.test.ts: A and B, the open records and specimens, Kew's author, the lead and the guard, the
  elimination test and UPS's 1600, names Kew marks invalid, the fill (a second run writes nothing) and the words.
- tests/e2e/r278b-type-specimen.spec.ts: the line on made-up fixture entries (Copiapoa humilis a holotype on its
  basionym's sheet; Hesperocyparis lusitanica read with none; Copiapoa cinerea not read), its place after "Published in",
  and no sideways scroll at 320 px.
- tests/unit/r198a and tests/e2e/r198b: the glossary's new word (58 entries). terms.ts and r103b are unchanged: the
  word is drawn as a link, with no tip (an earlier draft of this record named r103b).
- tests/unit/r278a 10 and 11: records found and none named, with why, never "none"; no field for a page with no Kew
  entry; and where the name was published, drawn by the server, every word escaped.
- tests/unit/r87l: renders Elsewhere with the server's "Published in" as its head, as the page does; its expectations
  are unchanged.
