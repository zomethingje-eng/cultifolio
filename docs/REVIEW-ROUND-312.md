# Round 312: two names set back by the hand list, ahead of round 308

17 December 2026. The reviewer's reply 17 (part 2), passed on by the owner: on the live site *Carpobrotus edulis* was
headed "Kaffir Fig" and *Lycium afrum* "Kaffir boxthorn" (the DATA-1 session's scan for round 308; the reviewer read
both pages). Round 308, which takes such words out of every source's common names and out of the search, is built
after rounds 297 and 298. These two headings were not to wait for it.

## What changed

- `corrections/hand-list.json`: two names kept from heading a page, each with its reason and the day (11 names now).
  The hand list (round 176) is read at every read of a page, so the species pages' headings change with the deploy and
  no page is built again.
- `tests/unit/r312a-two-names-set-back.test.ts`: the list holds both; the spellings it folds; *Carpobrotus edulis* is
  headed by its next English name; *Lycium afrum*, with no other, by none.
- `tests/e2e/r176b-marks.spec.ts`: /about/corrections lists 11 names (it held 9).

## Checked

- The rule run on the two pages' own data as the corpus holds it (k2701245, k2496320; read only), with the list as
  this round leaves it: *Carpobrotus edulis* is headed "Ice plant"; *Lycium afrum* is given no `common` by the rule.
  (Corrected in round 314: this said the page "shows its scientific name alone", which was the rule's answer and not
  the page's. The page still led with the name after this round's deploy; round 314 mends that.) Both names stay in the page's full list of names and in the search, as round 176 rules:
  the hand list sets a name back and never removes one. Round 308 removes them.
- r312a and r176a: 18 tests.

## Not yet

- The index's own copy of a heading (search rows, the family, genus and region lists, the front page's tiles) holds
  "Kaffir Fig" and "Kaffir boxthorn" until the next index step (index, img, upload), which reads the hand list and
  prints the entries it applied. Run after tonight's deploy, before or after the mapped-rock fill.
- The other 26 pages that hold such a word among their other names, and the search: round 308.
