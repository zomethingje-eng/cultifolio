# Round 273: Growers reading first, Compare's pairs, the search sheet, the bar (UX-5 5.2 to 5.5, amendments 11 and 13)

On round 272 (session 2's train after 274 and 274b). Code, tests and the record:

1. **5.2 Growers.** With a live report, /growers leads with the lead sentence, "Latest reports" (the three newest as rows:
   species, tag, grower, where, day, opening line) with "All {n} ›", "Guides" with "All {n} ›", then "Write your own"
   (Pick one of my plants, Write from memory, How reports work ›). "How this works" keeps its words in a closed fold. With
   no report the page is as it was. `src/lib/growers/latest-rows.ts` holds the row's rule.
2. **5.3 Compare's pairs.** "Or start with a pair" under the field on an empty /compare. The first is the front page's
   pair (UX-5 §3). The other two are picked by a stated rule over the index of 16 December (`compare-pairs.ts`,
   /about/how#compare-pairs). The figures are read live from the species' pages; a pair with a page missing is left out.
   The front page's "Compare these two →" is round 271's: it can use `pairHref(COMPARE_PAIRS[0])`.
3. **5.4 The search sheet.** The bar's box, opened at 960 px and less, becomes a sheet from the top: the title with
   Cancel, the field with Search, the hint. Escape and Cancel close it and give the cursor back to the magnifier. Without
   scripts the magnifier is the link it was.
4. **5.5 and amendment 11.** The trail and the box stay in the bar (no change). Growers and Compare join the bar from
   1,200 px; Compare is lit on /compare, Reference no longer there.
5. **Amendment 13.** One sentence for the search limit (`limitSentence`), used by the front page, the bar's box and
   /search, the wait rounded up.

Tests: r273a (unit), r273b (e2e); the tests that read the bar's links at 1,280 px and /growers's writing card moved.
