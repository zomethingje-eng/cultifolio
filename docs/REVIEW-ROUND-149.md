# Round 149: the orders, Helpful on guides, and each grower's Helpful marks (the owner's decisions of 30 November 2026)

Built in the clone on 1 December 2026, during the daily run.

## The owner's decisions

- Reports and guides read **Newest, Oldest or Most helpful**; Most helpful a choice, never the default.
- **Helpful on guides.**
- Each grower's Helpful marks shown as **a plain count**, beside their name on a card, on their page and at the desk, to
  inform Recognised. **No automatic tag** earned by Helpful counts for now (a count of presses can be pushed by one
  person from several browsers, and a popular account is not a correct one): revisit with real data, a factual name and
  distinct readers if one is built.

## Done

- **The orders** (`src/lib/growers/sort.ts`, `SortLinks.svelte`): on the reports list, one species' reports and a grower's
  page and their guides, and the guides list, as links (`?sort=newest|oldest|helpful`), so a list sorts without a script
  and its address can be shared; Newest by a change else the posting, Oldest by the posting, Most helpful with a tie to
  the newer. A species page's "From growers" gains Oldest and opens on "Nearest your conditions" once they are read on
  the device (until then, and for a reader with none, Newest); a reader's own choice is kept.
- **Helpful on guides** (`/api/growers/helpful` with `guide`; the registry's `guide-helpful` and `guide-counts`): once per
  reader, taken back on a second press, never on one's own guide; the guide's page has the button, the lists its count.
  The reader's record keeps a guide's mark as `guide:<name>` beside the reports'.
- **Each grower's Helpful marks** (the registry's `helpful-tally` and `tallies`): moved by every mark that changes, on a
  report or a guide; the readers counted distinct (one reader's marks on several of a grower's reports are one reader).
  Beside a grower's name on a card, once above zero: "· marked helpful 12 times"; on their page, "Marked helpful 12 by 7
  readers", with "A mark says a reader found it useful, not that it is right"; at the desk's Growers tab beside each.
- /about/how (`#orders`, `#helpful-totals`; Helpful "in none of the counts across reports", where it read "in no
  count", which the totals would make untrue). /changes.

## Calls made, said so they can be reversed

- **A tally above zero only** beside a name: a "0" beside every new grower would read as a verdict.
- **The tally starts at this round:** the marks given before it (from 30 November, when posting opened) are not in it.
  There were none on the live site that evening.

## Tests

- r149a (unit, 4): the three orders and their tie; a guide by its day; an unknown order Newest; the tally with each mark
  in and out and its readers distinct; Helpful on a guide once per reader, taken back, counted with its grower. FAILED on
  3ca5a0f.
- r149b (browser, 2): the orders as links, the one in force marked; Most helpful puts the marked report first, Oldest the
  first posted; "· marked helpful 1 time" beside the name; "1 by 1 reader" on the grower's page; Helpful on a guide that
  does not exist refused. FAILED on 3ca5a0f.
- Moved: r87p and r87rec (the newest rounds on /changes), and r87rec's unit test reads the newest 1,000 lines for round 87's, where the newest 100 no longer reach it.

## Gate and deploy

With round 148's: see docs/REVIEW-ROUND-148.md, "Gate and deploy".
