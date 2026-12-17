# Round 314: a name the hand list sets back never leads a species page

17 December 2026. Found by the coordinator on the live site, a minute after round 312's deploy (version
bca1e5dc, 19:45 UTC): *Carpobrotus edulis* was headed "Ice plant", as round 312's record says, and *Lycium afrum*'s
title and the line under its heading still said "Kaffir boxthorn". Round 312's record said that page "shows its
scientific name alone". That was not checked on a page: it was read from the name rule's answer (`common`
undefined), and the page does not draw from that alone.

## The cause

`englishNames` keeps a set-back name in `commons` (for the search, round 176) and places it after the first three
other names. The species page's server made its list as `[common, ...commons]`, four at most, and the page leads with
the first of that list: its title, its share text, its structured data's `alternateName`, the line under the heading.
So round 176's rule, "kept from heading a page and from the first three names shown", held only on a page with three
other English names. With one or two others the set-back name stood second or third; with none it led. Since 3
December this was true of any of the nine names then on the list; no page is known to have shown one so before
today's two.

## What changed

- `src/lib/dossier/index-entry.ts`: `shownNames(names, page)`, the list a species page shows by its heading. A
  set-back name is shown only as the fourth, behind three others; where the page has not three others it is not
  shown by the heading, and a page with no other English name shows its scientific name alone.
- `src/routes/species/[slug]/+page.server.ts`: `commonNames` is that list. The page's own code is unchanged, so its
  first download is unchanged.
- `tests/unit/r314a-set-back-never-leads.test.ts`: the four cases, and that the page's server sends that list.
- `docs/REVIEW-ROUND-312.md`: its sentence on *Lycium afrum* corrected.

Nothing is removed from a page's data file or from the search; round 308 does that for every source.

## Checked

- r314a, r312a, r176a: 23 tests.
- After the deploy: both pages read again on the live site (the title, the heading's line, the structured data),
  in this record's last section.

## Not yet

- The index's entry for *Lycium afrum* has no `common` and keeps the name among `commons`, which the search answers
  to and no list draws as a heading (round 176; nothing in `src` reads `commons[0]` as a name to show).
- Round 308.
