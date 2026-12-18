# Round 315: one rule for "How cold it gets", told to the lists

18 December 2026. Session 1's half of round 315 (the reviewer's reply 22), on round 327 (955775bf, DATA-1's half, on round 321). A reader sees nothing from this round: every card of the site is still not shown, and the word for `cold` in `LIST_SECTIONS` stays "not yet drawn". DATA-1 turns that word once this round is in.

## What was missing

Round 327 gave the lists a way to be told which sections a species page draws (`ListPage.homes`). Where a page does not draw the section a fact stands in, the lists draw nothing in that spot, and the closed list says "not shown: this page has no "How cold it gets" section, where it would stand".

Nothing told them yet. The page decided whether to draw "How cold it gets" by its own condition (`extremesShown || zoneWhy`, three times in `+page.svelte`), and its load passed no `homes`. Once the word for `cold` was turned, a page with a soil-temperature fact and no such section would have been served the cold line, with nowhere to draw it, and its closed list would have said "taken". The owner's ruling A of 17 December is that "taken" means the row is on the page.

## What changed

- **`src/lib/ui/ref/cold-words.ts`:** `coldSectionDrawn(climate)` is the one rule. A page with a habitat climate (`climate.status` "ok") draws the section: its daily extremes, or, without them, the reason it has no zone (`notDerived`, which is never null there). A page with none draws neither. It is the page's old condition, written once.
- **`src/routes/species/[slug]/+page.svelte`:** the section and its two rows in the section index are drawn `{#if coldDrawn}`, from that rule.
- **`src/routes/species/[slug]/+page.server.ts`:** the load tells the lists `homes: { cold: coldSectionDrawn(d.climate) }`, the same rule's answer.
- No reader change, so there is no `/changes` line. No About page changes; /about/data's sentence on "not shown" reads round 327's table and changes when the word turns.

## The cold count (DATA-1, before this round)

0 of 38,023 pages on the live corpus (f9315d19d5b43a60) whose ground tally holds a soil figure lack the section. Every one has a habitat climate:
- 35,762 have the section's four figures;
- 2,261 have the reason they have no zone (1,482 for the weather cell's height, 779 for the sea), and the cold line stands under that sentence.

The file is `ux-handoff\reports\2026-12-18-data1-cold-count.md`. So on the corpus today no page loses the line, and the "not shown" case is the fixture's (Hesperocyparis lusitanica), held by the tests.

## Tests

- **r315a (new, unit).** It drives the species page's own load, with the word for `cold` turned as DATA-1 will turn it and the soil card shown.
  1. On every fixture page, the rule is the page's old condition in both units. The fixture holds pages of both kinds: two with a habitat climate, three with none.
  2. The load tells the lists the rule's answer on every fixture page.
  3. Copiapoa cinerea (a habitat climate) gets the cold line and "taken". Hesperocyparis lusitanica (none) gets no cold line, no word of it anywhere in its data, and "not shown: this page has no "How cold it gets" section, where it would stand".
  4. The page mounted on those loads draws the line inside "How cold it gets" on the first, and on the second neither the section nor the line.
- **r315b (new, spec).** On every served fixture page, at 1280 and on the phone: the section and its index rows are where the rule says, and no line of a list stands in the section.

## Checks

The runs are written in below before the push.
